// The simple editor: what was pressed on the page, and how to read and change it.
// Like the rest of lib/editor, this works on the page inside the editor's iframe, where no scripts run.

import {
  FEATURE_ATTR,
  INPUT_ATTR,
  isVideoUrl,
  MEDIA_ATTR,
  RECIPIENT_ATTR,
  setMedia,
  slotOf,
  SLOT_ATTR,
  VIDEO_SRC_ATTR,
  type Slot,
} from "@/lib/site-template";
import { fontStylesheet, isPageFont } from "@/lib/fonts";
import { isElement, isTag, isTextElement } from "./dom";

/** "all": everything can be changed (admins). "parts": only the template's editable parts. */
export type Scope = "all" | "parts";

export type Target = {
  kind: "text" | "media" | "setting" | "song" | "embed" | "name" | "box";
  el: HTMLElement;
  /** The editable part it is, if it is one. */
  slot: Slot | null;
};

/** Styles only the simple editor sees, after the shared ones in dom.ts. */
const INLINE_CSS = `
html{scroll-behavior:auto!important;-webkit-tap-highlight-color:transparent}
body *{cursor:pointer!important}
[data-sl-off]{display:none!important}
[data-sl-selected]{outline:2px solid #fff!important;outline-offset:3px;box-shadow:0 0 0 5px rgba(9,9,11,.85)!important}
[data-sl-editing],[data-sl-editing] *{cursor:text!important;user-select:text!important;-webkit-user-select:text!important}
[data-sl-editing]{caret-color:#71717a;min-width:1ch}
[data-sl-tab]:focus-visible{outline:2px dashed #fff!important;outline-offset:3px;box-shadow:0 0 0 5px rgba(9,9,11,.7)!important}
`;

const songSetting = (doc: Document) => doc.querySelector<HTMLElement>(`[${INPUT_ATTR}="song"]`);
const fontSettings = (doc: Document) => Array.from(doc.querySelectorAll<HTMLElement>(`[${INPUT_ATTR}="font"]`));

/** Gets the page ready. Call it again after undo, which replaces the whole page. */
export function prepareInline(doc: Document, scope: Scope) {
  if (!doc.head.querySelector('style[data-sl-editor="inline"]')) {
    const style = doc.createElement("style");
    style.setAttribute("data-sl-editor", "inline");
    // Decorations usually let presses through; admins can change them too
    style.textContent = INLINE_CSS + (scope === "all" ? "img{pointer-events:auto!important}" : "");
    doc.head.append(style);
  }
  // The song is changed with the page's music button, and fonts with the texts that use them.
  // Their settings would only show a long link or a font's name among the page's own words
  const reachable = [...fontSettings(doc), ...(doc.querySelector("[data-storyly-music]") ? [songSetting(doc)] : [])];
  for (const el of reachable) el?.closest(".setup")?.setAttribute("data-sl-off", "");
  // Editable parts can be reached with the keyboard too
  for (const el of doc.querySelectorAll<HTMLElement>(`[${SLOT_ATTR}], [data-storyly-music]`)) {
    if (el.tabIndex >= 0 || el.closest("[data-sl-off]") || targetOf(el, scope)?.el !== el) continue;
    el.tabIndex = 0;
    el.setAttribute("data-sl-tab", "");
  }
  showFonts(doc);
}

// ---------- What was pressed ----------

const INLINE_TAGS = ["SPAN", "B", "I", "EM", "STRONG", "SMALL", "MARK", "U"];
const MARKED = `[${SLOT_ATTR}], [${RECIPIENT_ATTR}], img, video, iframe`;

/** What pressing this element (or something in it) changes. */
export function targetOf(start: Element, scope: Scope): Target | null {
  const { body } = start.ownerDocument;
  for (let node: Element | null = start; node && node !== body && isElement(node); node = node.parentElement) {
    const el: HTMLElement = node;
    if (el.hasAttribute(RECIPIENT_ATTR)) return { kind: "name", el, slot: null };
    const slot = slotOf(el);
    if (slot) {
      if (slot.input) return { kind: slot.input === "song" ? "song" : "setting", el, slot };
      return { kind: slot.type === "image" ? "media" : "text", el, slot };
    }
    if (el.hasAttribute("data-storyly-music")) {
      const setting = songSetting(start.ownerDocument);
      if (setting) return { kind: "song", el, slot: slotOf(setting) };
      return scope === "all" ? { kind: "song", el, slot: null } : null;
    }
    if (scope !== "all") continue;
    if (isTag(el, "IMG", "VIDEO")) return { kind: "media", el, slot: null };
    if (isTag(el, "IFRAME")) return { kind: "embed", el, slot: null };
    if (el.querySelector("iframe") && el.hasAttribute("data-storyly-map")) {
      return { kind: "embed", el: el.querySelector("iframe")!, slot: null };
    }
    // Typing into something that holds an editable part or a picture could delete it
    if (isTextElement(el) && !el.querySelector(MARKED)) {
      const parent: HTMLElement | null = el.parentElement;
      const partOfText = isTag(el, ...INLINE_TAGS) && parent && parent !== body && isTextElement(parent);
      if (partOfText && !parent.querySelector(MARKED)) continue;
      return { kind: "text", el, slot: null };
    }
  }
  return null;
}

const isDecoration = ({ kind, slot }: Target) => kind === "media" && !slot;

/** What pressing this place on the page changes. */
export function findTarget(doc: Document, pressed: Element, x: number, y: number, scope: Scope): Target | null {
  // Things under the one that was pressed too: shadows and drawings often lie over a photo or text
  const stack = [pressed, ...doc.elementsFromPoint(x, y)].filter((el) => el !== doc.body && el !== doc.documentElement);
  const found = stack.map((el) => targetOf(el, scope)).filter((t) => t !== null);
  // A picture that only decorates must not block the words or the photo under it
  const best = found.find((t) => !isDecoration(t)) ?? found[0];
  if (best && (!isDecoration(best) || best === found[0])) return best;
  // A label or frame around just one editable part stands for it
  for (const el of stack) {
    const inside = el.querySelectorAll(`[${SLOT_ATTR}]`);
    if (inside.length > 1) break;
    const only = inside.length === 1 && targetOf(inside[0], scope);
    if (only) return only;
  }
  if (scope !== "all" || !isElement(stack[0])) return null;
  const section = stack[0].closest<HTMLElement>(`[${FEATURE_ATTR}], section, header, footer, article`);
  return { kind: "box", el: section ?? stack[0], slot: null };
}

/** The part of the page that can be hidden as a whole, and its name. */
export function featureOf(el: Element) {
  const part = el.closest<HTMLElement>(`[${FEATURE_ATTR}]`);
  return part && { el: part, name: part.getAttribute(FEATURE_ATTR) || "Section" };
}

/** Only what is hidden itself, not what is inside something hidden. */
export const hiddenParts = (doc: Document) =>
  Array.from(doc.querySelectorAll<HTMLElement>("[data-storyly-hidden]")).filter(
    (el) => !el.parentElement?.closest("[data-storyly-hidden]"),
  );

// ---------- Text ----------

/** The text with its line breaks, as it is saved. */
export function readText(el: Element): string {
  const keeps = /^(pre|break-spaces)/.test(el.ownerDocument.defaultView?.getComputedStyle(el).whiteSpace ?? "");
  const read = (node: Node): string => {
    let out = "";
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) out += keeps ? child.textContent : (child.textContent ?? "").replace(/\s+/g, " ");
      else if (child.nodeName === "BR") out += "\n";
      else if (isElement(child)) {
        // Some browsers start a new block for each line typed
        if (isTag(child, "DIV", "P") && out && !out.endsWith("\n")) out += "\n";
        out += read(child);
      }
    }
    return out;
  };
  return read(el)
    .replace(/ *\n */g, "\n")
    .trim();
}

export function writeText(el: Element, text: string) {
  const doc = el.ownerDocument;
  el.replaceChildren(
    ...text.split("\n").flatMap((line, i) => [...(i ? [doc.createElement("br")] : []), doc.createTextNode(line)]),
  );
}

/** The other places that show the same editable part. */
const twins = (el: Element) => {
  const id = el.getAttribute(SLOT_ATTR);
  if (!id) return [];
  return Array.from(el.ownerDocument.querySelectorAll<HTMLElement>(`[${SLOT_ATTR}="${id}"]`)).filter((t) => t !== el);
};

/** Writes text into an element and the other places that show it. */
export function setText(el: HTMLElement, text: string) {
  for (const each of [el, ...twins(el)]) writeText(each, text);
}

// ---------- Photos, videos and links ----------

/** Puts a photo or video in place of this one. Returns the element that now shows it. */
export function replaceMedia(el: HTMLElement, url: string): HTMLElement {
  const others = twins(el);
  const shown = replaceOne(el, url);
  for (const other of others) replaceOne(other, url);
  return shown;
}

function replaceOne(el: HTMLElement, url: string): HTMLElement {
  if (el.hasAttribute(MEDIA_ATTR)) {
    setMedia(el, url);
    return el;
  }
  const doc = el.ownerDocument;
  const video = isVideoUrl(url);
  let shown = el;
  if (video !== isTag(el, "VIDEO") && !el.hasAttribute(SLOT_ATTR)) {
    shown = doc.createElement(video ? "video" : "img");
    for (const name of ["class", "style", "id", "data-storyly-id"]) {
      const value = el.getAttribute(name);
      if (value !== null) shown.setAttribute(name, value);
    }
    if (video) for (const name of ["autoplay", "muted", "loop", "playsinline"]) shown.setAttribute(name, "");
    else shown.setAttribute("alt", "");
    el.replaceWith(shown);
  }
  // Other versions of the old file would be shown instead of the new one
  shown.querySelectorAll("source").forEach((source) => source.remove());
  if (isTag(shown.parentElement, "PICTURE")) {
    shown.parentElement!.querySelectorAll("source").forEach((source) => source.remove());
  }
  for (const name of ["srcset", "sizes", "poster"]) shown.removeAttribute(name);
  shown.setAttribute("src", url);
  return shown;
}

/** Whether this place can show a video (as well as, or instead of, a photo). */
export const takesVideo = ({ el, slot }: Target, scope: Scope) =>
  slot ? !!slot.video : scope === "all" || el.hasAttribute(MEDIA_ATTR);

/** Links that can't run code. Text without a kind ("example.com") becomes a web link. Null when it isn't allowed. */
export function cleanLink(text: string) {
  const link = text.trim();
  if (!link || /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))\S+$/i.test(link)) return link;
  return /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(link) ? `https://${link}` : null;
}

// ---------- Fonts ----------

const firstFamily = (list: string) => list.split(",")[0].replace(/["']/g, "").trim();

/**
 * The page's own script reads the font settings, and scripts don't run here. This does the same for the editor:
 * a variable that starts with a setting's original font gets its chosen one. Never saved.
 */
export function showFonts(doc: Document) {
  doc.querySelectorAll('[data-sl-editor="fonts"]').forEach((el) => el.remove());
  const chosen = new Map<string, string>();
  for (const el of fontSettings(doc)) {
    const [original, now] = [el.getAttribute("data-loaded")?.trim(), el.textContent?.trim()];
    if (original && now && now !== original && isPageFont(now)) chosen.set(original, now);
  }
  if (!chosen.size) return;
  const rules: string[] = [];
  for (const sheet of doc.querySelectorAll("style")) {
    for (const rule of Array.from(sheet.sheet?.cssRules ?? [])) {
      const { selectorText, style } = rule as CSSStyleRule;
      if (selectorText !== ":root") continue;
      for (const name of Array.from(style)) {
        const now = name.startsWith("--") && chosen.get(firstFamily(style.getPropertyValue(name)));
        if (now) rules.push(`${name}:"${now}",${style.getPropertyValue(name)}`);
      }
    }
  }
  for (const font of new Set(chosen.values())) {
    const link = doc.createElement("link");
    link.setAttribute("data-sl-editor", "fonts");
    link.rel = "stylesheet";
    link.href = fontStylesheet(font);
    doc.head.append(link);
  }
  const style = doc.createElement("style");
  style.setAttribute("data-sl-editor", "fonts");
  style.textContent = `:root:root{${rules.join(";")}}`;
  doc.head.append(style);
}

/** The font setting that a text's font comes from, if any. */
export function fontSettingOf(el: HTMLElement): Target | null {
  const doc = el.ownerDocument;
  const family = firstFamily(doc.defaultView?.getComputedStyle(el).fontFamily ?? "");
  const setting = fontSettings(doc).find((s) => s.textContent?.trim() === family);
  const slot = setting && slotOf(setting);
  return setting && slot ? { kind: "setting", el: setting, slot } : null;
}

// ---------- Values ----------

const readSlot = (el: Element) =>
  isTag(el, "IMG") ? (el.getAttribute(VIDEO_SRC_ATTR) ?? el.getAttribute("src") ?? "") : readText(el);

/** What each editable part shows now. */
export function readParts(doc: Document, slots: Slot[]) {
  const values: Record<string, string> = {};
  for (const { id } of slots) {
    const el = doc.querySelector(`[${SLOT_ATTR}="${id}"]`);
    if (el) values[id] = readSlot(el);
  }
  return values;
}
