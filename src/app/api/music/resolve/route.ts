import { apiUser, HttpError, json, route } from "@/lib/http";
import { limitMusic, resolveArchiveTrack } from "@/server/music";

/** The address of an Internet Archive song (?id=...). */
export const GET = route(async (req) => {
  limitMusic((await apiUser()).id, "song");
  const id = (req.nextUrl.searchParams.get("id") ?? "").trim();
  if (!id) throw new HttpError(400, "id required");
  return json(await resolveArchiveTrack(id));
});
