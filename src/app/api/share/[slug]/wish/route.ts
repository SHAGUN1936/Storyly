import { z } from "zod";
import { json, readJson, route, type RouteContext } from "@/lib/http";
import { WISH_MAX } from "@/lib/constants";
import { emailWish } from "@/server/wishes";

export const runtime = "nodejs";

const schema = z.object({ wish: z.string().trim().min(1, "Pehle apni wish likho.").max(WISH_MAX) });

/** Emails a wish typed on a shared page to the page's owner. Public: visitors are not signed in. */
export const POST = route<RouteContext<"slug">>(async (req, { params }) => {
  const { wish } = await readJson(req, schema);
  await emailWish((await params).slug, wish);
  return json({ ok: true });
});
