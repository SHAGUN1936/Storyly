// Templates imported from a website ("site" templates).
//
// The template is one HTML document. Editable parts carry data-storyly-slot="<id>", and the template's
// `slots` list says what each one is. A user's page stores only the values they changed;
// applySlotValues() writes them into the document when the page is shown.
//
// Pages render inside a sandboxed iframe (no access to the site's cookies), see <SiteFrame>.

import { parse } from "node-html-parser";
import { z } from "zod";
import { parseSong, songValue } from "./song";

export const SLOT_ATTR = "data-storyly-slot";
/** The music button. Its value is the page's song (see lib/song). */
export const MUSIC_ATTR = "data-storyly-music";

export const slotSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]{1,40}$/i),
  label: z.string().trim().min(1).max(60),
  type: z.enum(["text", "image"]),
  /** Image slots only: a video can be used instead of a photo. */
  video: z.boolean().optional(),
  /** Text slots that are settings: chosen with a special control instead of typed. */
  input: z.enum(["song", "font", "choice", "date"]).optional(),
  /** What a "choice" can be. */
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
  /** The part of the page it belongs to, for grouping in the form. */
  group: z.string().max(60).optional(),
  default: z.string().max(2000),
});

export type Slot = z.infer<typeof slotSchema>;

export type SiteStructure = {
  type: "site";
  /** The full HTML document. */
  document: string;
  slots: Slot[];
};

export function isSiteStructure(value: unknown): value is SiteStructure {
  const v = value as SiteStructure | null;
  return !!v && typeof v === "object" && v.type === "site" && typeof v.document === "string" && Array.isArray(v.slots);
}

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Only plain web or Cloudinary image links can replace an image. */
const isSafeImageUrl = (url: string) => /^https:\/\/[^\s"'<>]+$/i.test(url);

/**
 * Photo-or-video spots: an <img data-storyly-media>. A video is kept in data-storyly-video-src and the
 * <img> shows its first frame; the page's own script swaps in a <video> when the page is live.
 */
export const MEDIA_ATTR = "data-storyly-media";
export const VIDEO_SRC_ATTR = "data-storyly-video-src";

export const isVideoUrl = (url: string) => /[.](mp4|mov|webm)([?]|#|$)/i.test(url);

/** Works on browser elements and on node-html-parser ones. */
type AttrElement = {
  getAttribute(name: string): string | null | undefined;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): unknown;
};

/** Puts a photo or video link into a photo-or-video spot. */
export function setMedia(el: AttrElement, url: string) {
  if (!isVideoUrl(url)) {
    el.removeAttribute(VIDEO_SRC_ATTR);
    el.setAttribute("src", url);
    return;
  }
  el.setAttribute(VIDEO_SRC_ATTR, url);
  // Cloudinary makes a still of the first frame; for other videos the current picture stays as the poster
  if (url.includes("res.cloudinary.com") && url.includes("/video/upload/")) {
    el.setAttribute(
      "src",
      url.replace("/video/upload/", "/video/upload/so_0/").replace(/[.](mp4|mov|webm)(?=[?]|#|$)/i, ".jpg"),
    );
  }
}

/**
 * Shows the name the page was made for. It is not an editable part: it comes from the page itself and is locked
 * once the page exists, so a page can't be re-used for someone else.
 */
// Not "data-storyly-name": the editor keeps the names of pages and popups there (lib/editor/pages).
export const RECIPIENT_ATTR = "data-storyly-recipient";

/** The document with the user's values (and the page's name) written into the editable parts. Unknown or unsafe values are ignored. */
export function applySlotValues(structure: SiteStructure, values: Record<string, unknown>, name?: string | null) {
  const doc = parse(structure.document, {
    comment: true,
    blockTextElements: { script: true, style: true, noscript: true },
  });
  for (const slot of structure.slots) {
    const value = values[slot.id];
    if (typeof value !== "string" || value === slot.default) continue;
    if (slot.input === "song") {
      // Designs read a web link from the setting itself, but a song saved on this site only from their music button
      const song = parseSong(value);
      for (const el of doc.querySelectorAll(`[${MUSIC_ATTR}]`))
        el.setAttribute(MUSIC_ATTR, song ? songValue(song) : "");
    }
    for (const el of doc.querySelectorAll(`[${SLOT_ATTR}="${slot.id}"]`)) {
      if (slot.type === "image") {
        if (!isSafeImageUrl(value)) continue;
        if (el.hasAttribute(MEDIA_ATTR)) setMedia(el, value);
        else if (!isVideoUrl(value)) el.setAttribute("src", value);
      } else {
        el.set_content(escapeHtml(value).replace(/\n/g, "<br>"));
      }
    }
  }
  if (name) {
    for (const el of doc.querySelectorAll(`[${RECIPIENT_ATTR}]`)) el.set_content(escapeHtml(name));
  }
  return doc.toString();
}

/** True when the page shows the name it was made for. */
export const showsRecipient = (document: string) => !!parse(document).querySelector(`[${RECIPIENT_ATTR}]`);

/**
 * Marks the part of a page where visitors type a wish. Its form posts { type: "storyly:wish", wish } to the
 * page around it and gets { type: "storyly:wish-result", ok, message } back (see SharedSitePage).
 */
export const WISH_ATTR = "data-storyly-wish";

export const hasWishForm = (structure: SiteStructure) => structure.document.includes(WISH_ATTR);

/** The document without its wish part, for pages that have no email to send wishes to. */
export function removeWishForm(document: string) {
  const doc = parse(document, { comment: true, blockTextElements: { script: true, style: true, noscript: true } });
  for (const el of doc.querySelectorAll(`[${WISH_ATTR}]`)) el.remove();
  return doc.toString();
}

export const LABEL_ATTR = "data-storyly-label";

/** A part of the page that can be switched off; its value is the part's name. */
export const FEATURE_ATTR = "data-storyly-feature";
/** Only groups fields in the form. */
export const GROUP_ATTR = "data-storyly-group";
/** A special control: "song", "font", "date" (written like "5 December 2003") or "choice" (with data-storyly-options="value=Label|value=Label"). */
export const INPUT_ATTR = "data-storyly-input";

/** "couple-names" -> "Couple names" */
export function humanizeSlotId(id: string) {
  const words = id.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Works on browser elements and on node-html-parser ones. */
type SlotElement = {
  tagName: string;
  textContent: string | null;
  getAttribute(name: string): string | null | undefined;
  hasAttribute(name: string): boolean;
  parentNode: unknown;
};

function groupOf(el: SlotElement) {
  for (let node = el.parentNode as Partial<SlotElement> | null; node; node = node.parentNode as typeof node) {
    const name = node.getAttribute?.(FEATURE_ATTR) || node.getAttribute?.(GROUP_ATTR);
    if (name) return name.slice(0, 60);
  }
}

/** The editable part an element is marked as, or null. */
export function slotOf(el: SlotElement): Slot | null {
  const id = (el.getAttribute(SLOT_ATTR) ?? "").replace(/[^a-z0-9_-]/gi, "").slice(0, 40);
  if (!id) return null;
  const isImage = el.tagName === "IMG";
  const input = slotSchema.shape.input.safeParse(el.getAttribute(INPUT_ATTR) ?? undefined).data;
  const options = (el.getAttribute("data-storyly-options") ?? "")
    .split("|")
    .filter(Boolean)
    .map((option) => {
      const [value, label = value] = option.split("=");
      return { value, label };
    });
  const group = groupOf(el);
  return {
    id,
    label: (el.getAttribute(LABEL_ATTR) ?? "").trim().slice(0, 60) || humanizeSlotId(id),
    type: isImage ? "image" : "text",
    ...(isImage && el.hasAttribute(MEDIA_ATTR) ? { video: true } : {}),
    ...(input ? { input } : {}),
    ...(input === "choice" ? { options } : {}),
    ...(group ? { group } : {}),
    default: isImage
      ? (el.getAttribute(VIDEO_SRC_ATTR) ?? el.getAttribute("src") ?? "")
      : (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 2000),
  };
}

/** The editable parts of a page, in page order. The first element with an id wins. */
export function readSlots(document: string): Slot[] {
  const doc = parse(document, { comment: true, blockTextElements: { script: true, style: true, noscript: true } });
  const slots = new Map<string, Slot>();
  for (const el of doc.querySelectorAll(`[${SLOT_ATTR}]`)) {
    const slot = slotOf(el);
    if (slot && !slots.has(slot.id)) slots.set(slot.id, slot);
  }
  return [...slots.values()];
}
