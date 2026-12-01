// Uploads a photo or video from the browser, straight to Cloudinary. (Songs are saved differently: see song-file.ts.)
//
// Files don't go through this site: Vercel refuses any request over 4.5 MB. The site only checks who is asking and
// gives permission for one file (see /api/uploads).

import { lightVideo } from "./video";

export type UploadPermission = { url: string; fields: Record<string, string> };

/** Returns the file's address. `onProgress` gets 0 to 100. Failures are errors with a message to show. */
export async function uploadFile(file: File, onProgress?: (percent: number) => void): Promise<string> {
  const res = await fetch("/api/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, size: file.size }),
  });
  const permission = (await res.json().catch(() => ({}))) as Partial<UploadPermission> & { message?: string };
  if (!res.ok || !permission.url || !permission.fields) throw new Error(permission.message || "Upload failed");

  const body = new FormData();
  for (const [name, value] of Object.entries(permission.fields)) body.append(name, value);
  body.append("file", file);
  const address = await send(permission.url, body, onProgress);
  // Cloudinary makes a video's lighter copy when it is first asked for. Asked for now, it is ready for visitors
  const light = lightVideo(address);
  if (light !== address)
    void fetch(light)
      .then((copy) => copy.arrayBuffer())
      .catch(() => {});
  return address;
}

/** fetch() can't report upload progress, so this uses the older way. */
function send(url: string, body: FormData, onProgress?: (percent: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.responseType = "json";
    request.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    request.onerror = () => reject(new Error("Upload failed. Check your internet and try again."));
    request.onload = () => {
      const result = request.response as { secure_url?: string; error?: { message?: string } } | null;
      if (request.status === 200 && result?.secure_url) resolve(result.secure_url);
      else {
        const problem = result?.error?.message ?? "";
        console.error("[upload]", request.status, problem);
        // Wrong CLOUDINARY_* settings: nothing the person uploading can fix
        const settings = request.status === 401 || /cloud_name|api_key|signature/i.test(problem);
        reject(new Error(settings ? "Uploads are not set up correctly on this site." : problem || "Upload failed"));
      }
    };
    request.send(body);
  });
}
