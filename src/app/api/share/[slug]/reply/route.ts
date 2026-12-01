import { json, readJson, route, type RouteContext } from "@/lib/http";
import { replySchema } from "@/lib/reply";
import { emailReply } from "@/server/wishes";

export const runtime = "nodejs";

/** Emails what a visitor chose to send (answers and a photo) to the page's owner. Nothing is stored. Public. */
export const POST = route<RouteContext<"slug">>(async (req, { params }) => {
  await emailReply((await params).slug, await readJson(req, replySchema));
  return json({ ok: true });
});
