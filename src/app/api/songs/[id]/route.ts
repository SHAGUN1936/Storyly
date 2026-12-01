import { HttpError, route, type RouteContext } from "@/lib/http";
import { readSong } from "@/server/songs";

export const runtime = "nodejs";

/** Plays a saved song. Safari only plays sound it can ask for in parts ("Range"). */
export const GET = route(async (req, { params }: RouteContext<"id">) => {
  const { id } = await params;
  const bytes = /^[\w-]{24}$/.test(id) ? await readSong(id) : null;
  if (!bytes) throw new HttpError(404, "Song not found");

  const size = bytes.length;
  const headers = {
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes",
    // A song never changes
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (!range || (!range[1] && !range[2])) {
    return new Response(bytes, { headers: { ...headers, "Content-Length": String(size) } });
  }
  // "bytes=-500" means the last 500
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      ...headers,
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
    },
  });
});
