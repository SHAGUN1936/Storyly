import { apiUser, route } from "@/lib/http";
import { limitMusic, openStream, STREAM_MAX_BYTES } from "@/server/music";

/** Reads a song from a music site for the editor, which draws and trims it (?url=…). */
export const GET = route(async (req) => {
  limitMusic((await apiUser()).id, "song");
  const song = await openStream(req.nextUrl.searchParams.get("url") ?? "");
  // Not every site says how large its file is
  let size = 0;
  const limit = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, out) {
      size += chunk.length;
      if (size > STREAM_MAX_BYTES) out.error(new Error("Song is too large"));
      else out.enqueue(chunk);
    },
  });
  return new Response(song.body!.pipeThrough(limit), {
    headers: {
      // Never as a page, whatever the music site sent
      "Content-Type": "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
});
