"use server";

// Actions on the signed-in user's own pages (My pages).

import { headers } from "next/headers";
import { z } from "zod";
import { refreshPages } from "@/lib/action";
import { requireUser } from "@/lib/auth";
import { toFriendlyError } from "@/lib/http";
import { db } from "@/lib/db";
import { isSiteStructure } from "@/lib/site-template";
import { toId } from "@/lib/utils";
import { changeShareSlug, savePageQr, createSitePage, deletePage, getShareInfo, updateSitePage } from "@/server/pages";
import { isAdmin } from "@/lib/roles";

export async function deleteMyPage(id: string) {
  const user = await requireUser();
  await deletePage(id, user.id);
  refreshPages();
}

async function requestOrigin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

/** Share link + QR code image, or an error message the dialog can show. Admins can share any page. */
export async function getMyPageShareInfo(id: string) {
  const user = await requireUser();
  try {
    return { ok: true as const, ...(await getShareInfo(id, user, await requestOrigin())) };
  } catch (err) {
    return { ok: false as const, message: toFriendlyError(err).message };
  }
}

/** Changes the end of a page's share link; the old link keeps leading to the page. Owner or admin. */
export async function changeMyPageLink(id: string, link: string) {
  const user = await requireUser();
  try {
    await changeShareSlug(id, user, String(link));
    refreshPages();
    return { ok: true as const, ...(await getShareInfo(id, user, await requestOrigin())) };
  } catch (err) {
    return { ok: false as const, message: toFriendlyError(err).message };
  }
}

/** Saves the QR card design (picture, colour, text) so it reopens the same way. Owner or admin. */
export async function saveMyPageQr(id: string, design: unknown) {
  const user = await requireUser();
  try {
    await savePageQr(id, user, design);
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, message: toFriendlyError(err).message };
  }
}

type SaveResult = { ok: true; id: string } | { ok: false; message: string };

const settings = z.object({ eventDate: z.string(), wishEmail: z.string().max(254).optional() });
const details = settings.extend({ values: z.record(z.string(), z.string()) });

/** Creates and publishes a page from an imported ("site") template. Its name can't change afterwards. */
export async function createMySitePage(
  templateId: string,
  input: z.input<typeof details> & { name: string },
): Promise<SaveResult> {
  const user = await requireUser();
  try {
    const template = toId(templateId) ? await db.template.findUnique({ where: { id: templateId } }) : null;
    if (!template || !isSiteStructure(template.structure) || (!template.published && !isAdmin(user.role))) {
      return { ok: false, message: "This template is not available." };
    }
    const data = details.extend({ name: z.string() }).parse(input);
    const page = await createSitePage(user.id, { id: template.id, structure: template.structure }, data);
    refreshPages();
    return { ok: true, id: page.id };
  } catch (err) {
    return { ok: false, message: toFriendlyError(err).message };
  }
}

/** Saves changes to one of the user's published pages. Refused once the page's date has passed. */
export async function updateMySitePage(id: string, input: z.input<typeof details>): Promise<SaveResult> {
  const user = await requireUser();
  try {
    await updateSitePage(id, user.id, details.parse(input));
    refreshPages();
    return { ok: true, id };
  } catch (err) {
    return { ok: false, message: toFriendlyError(err).message };
  }
}
