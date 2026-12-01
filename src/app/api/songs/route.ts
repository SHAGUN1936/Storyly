import { apiUser, HttpError, json, route } from "@/lib/http";
import { SONG_MAX_BYTES } from "@/lib/song";
import { saveSong } from "@/server/songs";

export const runtime = "nodejs";

/** Saves the trimmed part of a song. The request's body is the MP3 itself. */
export const POST = route(async (req) => {
  const user = await apiUser();
  if (Number(req.headers.get("content-length")) > SONG_MAX_BYTES) {
    throw new HttpError(413, "This part is too long. Choose a shorter one.");
  }
  return json({ url: await saveSong(user, new Uint8Array(await req.arrayBuffer())) });
});
