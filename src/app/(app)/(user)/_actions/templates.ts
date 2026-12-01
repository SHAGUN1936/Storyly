"use server";

import { SHARE_PATH, siteUrl } from "@/config/site";
import { getCurrentUser } from "@/lib/auth";
import { toFriendlyError } from "@/lib/http";
import { mailEnabled } from "@/lib/mail";
import { isSiteStructure, type SiteStructure } from "@/lib/site-template";
import { toId } from "@/lib/utils";
import { getTemplate } from "@/server/templates";

export type OpenedTemplate = {
  /** Null for visual-builder templates, which can't be personalised here yet. */
  structure: SiteStructure | null;
  /** Start of share links, e.g. "https://storyly.com/for/". */
  shareBase: string;
  mailReady: boolean;
  /** Admins design their page in the full editor instead of the simple form. */
  fullEditor: boolean;
};

/**
 * What the Preview and Use popups need. Loaded when one opens, because a template's design is large.
 * Visitors can preview published templates; drafts are for admins only.
 */
export async function openTemplate(
  id: string,
  sourceType: "Template" | "BuilderTemplate",
): Promise<({ ok: true } & OpenedTemplate) | { ok: false; message: string }> {
  try {
    const viewer = await getCurrentUser();
    const isAdmin = viewer?.role === "admin";
    const community = sourceType === "BuilderTemplate";
    const template = toId(id) ? await getTemplate(id, community ? "BuilderTemplate" : "Template", viewer) : null;
    const available = template && (isAdmin || (template.published && (!("approved" in template) || template.approved)));
    if (!available) return { ok: false, message: "This template is not available." };
    return {
      ok: true,
      // Pages are only made from the site's own templates
      structure: !community && isSiteStructure(template.structure) ? template.structure : null,
      shareBase: `${siteUrl()}${SHARE_PATH}`,
      mailReady: mailEnabled(),
      fullEditor: isAdmin,
    };
  } catch (err) {
    return { ok: false, message: toFriendlyError(err).message };
  }
}
