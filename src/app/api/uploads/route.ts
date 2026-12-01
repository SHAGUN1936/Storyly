import { uploadToCloudinary } from "@/lib/cloudinary";
import { AUDIO_EXTENSIONS, AUDIO_MAX_BYTES, UPLOAD_EXTENSIONS, UPLOAD_MAX_BYTES } from "@/lib/constants";
import { apiUser, HttpError, json, route } from "@/lib/http";

export const runtime = "nodejs";

/** Uploads one photo, video or song (form field "media") and returns its URL. */
export const POST = route(async (req) => {
  await apiUser();
  const file = (await req.formData()).get("media");
  if (!(file instanceof File) || file.size === 0) throw new HttpError(400, "No file uploaded");
  const isSong = AUDIO_EXTENSIONS.test(file.name);
  if (!isSong && !UPLOAD_EXTENSIONS.test(file.name)) {
    throw new HttpError(400, "Only photos, videos and songs can be uploaded");
  }
  if (isSong && file.size > AUDIO_MAX_BYTES) throw new HttpError(400, "Song is too large (max 20 MB)");
  if (file.size > UPLOAD_MAX_BYTES) throw new HttpError(400, "File is too large (max 100 MB)");
  const { secure_url } = await uploadToCloudinary(file, "user-media");
  // Not every phone plays every audio type; Cloudinary serves any of them as .mp3
  return json({ url: isSong ? secure_url.replace(/\.\w+$/, ".mp3") : secure_url });
});
