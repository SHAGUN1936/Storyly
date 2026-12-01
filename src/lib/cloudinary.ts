// Photo and video uploads to Cloudinary.

import "server-only";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { HttpError } from "./http";

let configured = false;

function client() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME?.trim() || !CLOUDINARY_API_KEY?.trim() || !CLOUDINARY_API_SECRET?.trim()) {
    throw new HttpError(503, "Uploads are not set up yet. Add the CLOUDINARY_* values to .env.");
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
    });
    configured = true;
  }
  return cloudinary;
}

/** Uploads a file (from a form) or raw bytes. Cloudinary detects image vs video. */
export async function uploadToCloudinary(file: Blob | Buffer, folder: string): Promise<UploadApiResponse> {
  const bytes = Buffer.isBuffer(file) ? file : Buffer.from(await file.arrayBuffer());
  return new Promise((resolve, reject) => {
    client()
      .uploader.upload_stream({ folder, resource_type: "auto" }, (err, result) =>
        err || !result ? reject(err ?? new Error("Upload failed")) : resolve(result),
      )
      .end(bytes);
  });
}

/** What may be uploaded. Cloudinary checks the file itself, not only its name. */
const FORMATS = "jpg,jpeg,png,gif,webp,mp4,mov,webm";

/**
 * What a browser needs to upload one file itself. Everything is signed, so nothing can be changed. The file's name is
 * chosen here and nothing is overwritten, so each permission works for one file. It ends after an hour.
 */
export function allowUpload(folder: string) {
  const { utils } = client();
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  const signed = {
    allowed_formats: FORMATS,
    folder,
    overwrite: "false",
    public_id: randomUUID(),
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloud_name}/auto/upload`,
    fields: { ...signed, api_key: String(api_key), signature: utils.api_sign_request(signed, String(api_secret)) },
  };
}

/** Cloudinary URL with a transform applied, e.g. thumbnailOf(url) -> 400x300 crop. */
export function transformUrl(url: string, transform: string) {
  return url.replace("/upload/", `/upload/${transform}/`);
}

export const thumbnailOf = (url: string) => transformUrl(url, "w_400,h_300,c_fill");

/** First frame of a video as a 400x300 thumbnail. */
export const videoThumbnailOf = (url: string) => transformUrl(url, "so_0,w_400,h_300,c_fill");
