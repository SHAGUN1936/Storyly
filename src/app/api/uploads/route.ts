import { z } from "zod";
import { allowUpload } from "@/lib/cloudinary";
import { UPLOAD_EXTENSIONS, UPLOAD_MAX_BYTES } from "@/lib/constants";
import { apiUser, HttpError, json, route } from "@/lib/http";

export const runtime = "nodejs";

const fileSchema = z.object({ name: z.string().min(1).max(300), size: z.number().int().positive() });

/**
 * Permission for a signed-in person to upload one photo or video. The browser then sends the file straight to
 * Cloudinary (see lib/upload): Vercel refuses any request over 4.5 MB, so files can't go through this site.
 */
export const POST = route(async (req) => {
  await apiUser();
  const file = fileSchema.safeParse(await req.json().catch(() => null));
  if (!file.success) throw new HttpError(400, "No file chosen");
  const { name, size } = file.data;
  if (!UPLOAD_EXTENSIONS.test(name)) throw new HttpError(400, "Only photos and videos can be uploaded");
  if (size > UPLOAD_MAX_BYTES) throw new HttpError(400, "File is too large (max 100 MB)");
  return json(allowUpload("user-media"));
});
