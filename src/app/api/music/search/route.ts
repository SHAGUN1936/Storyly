import { apiUser, json, route } from "@/lib/http";
import { limitMusic, searchMusic } from "@/server/music";

/** ?q=love&source=apple|free */
export const GET = route(async (req) => {
  limitMusic((await apiUser()).id, "search");
  const params = req.nextUrl.searchParams;
  return json({
    results: await searchMusic(params.get("q") ?? "", params.get("source") === "free" ? "free" : "apple"),
  });
});
