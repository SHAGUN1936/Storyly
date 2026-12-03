// A new template built from scratch (Admin → Templates → Create in editor): the wish style, the colours and
// the pages become one document, which then opens in the template editor.

import { BLOCKS } from "./blocks";
import { layoutById } from "./page-layouts";
import { runtimeMarkup } from "./runtime";
import { MODE_ATTR, type PageMode } from "./story";
import type { TemplateCategory } from "@/lib/constants";

/** Marks templates built here: they open in the template editor again. */
export const BUILT_ATTR = "data-storyly-built";
export const isBuiltHere = (document: string) => /<html[^>]*\sdata-storyly-built[\s=>]/i.test(document);

export const MAX_NEW_PAGES = 30;

export type StoryStyle = {
  id: string;
  label: string;
  hint: string;
  category: TemplateCategory;
  mode: PageMode;
  theme: string;
  pages: string[];
};

export const STORY_STYLES: StoryStyle[] = [
  {
    id: "single",
    label: "Single page",
    hint: "One sweet screen",
    category: "Single Page",
    mode: "",
    theme: "blush",
    pages: ["wish"],
  },
  {
    id: "flipbook",
    label: "Flip book",
    hint: "Swipe and the pages turn",
    category: "Flip Book",
    mode: "flip",
    theme: "cream",
    pages: ["cover", "photo", "polaroids", "letter", "ending"],
  },
  {
    id: "scrapbook",
    label: "Scrapbook",
    hint: "Photos and notes, one long scroll",
    category: "Scrapbook",
    mode: "scroll",
    theme: "paper",
    pages: ["cover", "polaroids", "timeline", "letter", "ending"],
  },
  {
    id: "website",
    label: "Website",
    hint: "A little site with a menu",
    category: "Website",
    mode: "website",
    theme: "sky",
    pages: ["cover", "gallery", "reasons", "letter"],
  },
  {
    id: "video",
    label: "Video",
    hint: "Press play and watch, with music",
    category: "Video",
    mode: "video",
    theme: "midnight",
    pages: ["cover", "photo", "quote", "photo", "ending"],
  },
  {
    id: "story",
    label: "Story",
    hint: "Tap through, like Instagram",
    category: "Story",
    mode: "story",
    theme: "sunset",
    pages: ["cover", "photo", "reasons", "wish", "ending"],
  },
];

export type StoryTheme = {
  id: string;
  label: string;
  bg: string;
  ink: string;
  accent: string;
  on: string;
  card: string;
  cardInk: string;
  head: string;
  /** Drawn over the background colour. */
  pattern?: string;
};

export const STORY_THEMES: StoryTheme[] = [
  {
    id: "blush",
    label: "Blush",
    bg: "#fff0f3",
    ink: "#4a2433",
    accent: "#e0567a",
    on: "#ffffff",
    card: "#ffffff",
    cardInk: "#4a2433",
    head: "Playfair Display",
  },
  {
    id: "cream",
    label: "Cream",
    bg: "#f8f0df",
    ink: "#40301f",
    accent: "#a9622f",
    on: "#ffffff",
    card: "#fffdf7",
    cardInk: "#40301f",
    head: "Cormorant Garamond",
  },
  {
    id: "paper",
    label: "Scrap paper",
    bg: "#efe3cb",
    ink: "#3d3122",
    accent: "#c2553f",
    on: "#ffffff",
    card: "#fffaf0",
    cardInk: "#3d3122",
    head: "DM Serif Display",
    pattern: "repeating-linear-gradient(0deg,transparent 0 31px,rgba(90,70,40,.09) 31px 32px)",
  },
  {
    id: "sky",
    label: "Sky",
    bg: "#eaf5ff",
    ink: "#17324d",
    accent: "#2f7fd1",
    on: "#ffffff",
    card: "#ffffff",
    cardInk: "#17324d",
    head: "Poppins",
  },
  {
    id: "sunset",
    label: "Sunset",
    bg: "#3b1634",
    ink: "#fff2ee",
    accent: "#ff8a65",
    on: "#35101f",
    card: "#fff6f1",
    cardInk: "#3b1634",
    head: "DM Serif Display",
    pattern: "linear-gradient(165deg,#7a2a55,#3b1634 55%,#1c0d2b)",
  },
  {
    id: "midnight",
    label: "Midnight",
    bg: "#0e0c17",
    ink: "#f4efff",
    accent: "#b79cff",
    on: "#1a1230",
    card: "#ffffff",
    cardInk: "#241c38",
    head: "Playfair Display",
    pattern: "radial-gradient(120% 80% at 50% 0%,#2c2150,transparent 70%)",
  },
  {
    id: "mono",
    label: "Black and white",
    bg: "#ffffff",
    ink: "#18181b",
    accent: "#18181b",
    on: "#ffffff",
    card: "#f4f4f5",
    cardInk: "#18181b",
    head: "Inter",
  },
];

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const fontLink = (family: string) =>
  `<link rel="stylesheet" data-storyly-font="${family}" href="https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@400;500;600;700&display=swap">`;

export type NewStory = {
  name: string;
  mode: PageMode;
  theme: string;
  pages: Array<{ layout: string; name: string }>;
  /** Adds the music button, so people can choose a song. */
  music: boolean;
};

export function buildStoryDocument({ name, mode, theme: themeId, pages, music }: NewStory) {
  const theme = STORY_THEMES.find((t) => t.id === themeId) ?? STORY_THEMES[0];
  const list = pages.slice(0, MAX_NEW_PAGES);
  const ids = list.map((_, i) => `p${i + 1}`);
  let countdown = false;

  const body = list
    .map((page, i) => {
      const layout = layoutById(page.layout);
      countdown ||= !!layout.countdown;
      const label = escapeHtml(page.name.trim() || layout.label).slice(0, 40);
      const inner = layout.build({
        slot: (key, slotLabel) => `data-storyly-slot="${ids[i]}-${key}" data-storyly-label="${slotLabel}"`,
        key: (base) => `${base}-${ids[i]}`,
        next: ids[i + 1],
        first: i ? ids[0] : undefined,
      });
      return `<div data-storyly-page="${ids[i]}" data-storyly-name="${label}" data-storyly-group="${label}"${i ? " hidden" : ""}>${inner}</div>`;
    })
    .join("\n");

  const song = music
    ? `\n${BLOCKS.find((b) => b.id === "music")!.html}\n<span data-storyly-slot="song-link" data-storyly-input="song" data-storyly-label="Song" data-storyly-hidden></span>`
    : "";
  const runtime = runtimeMarkup({ story: !!mode && mode !== "scroll", countdown });

  return `<!DOCTYPE html>
<html lang="en" ${BUILT_ATTR}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(name)}</title>
${fontLink("Inter")}
${theme.head === "Inter" ? "" : fontLink(theme.head)}
${fontLink("Caveat")}
<style>
  :root { --sl-bg:${theme.bg}; --sl-ink:${theme.ink}; --sl-accent:${theme.accent}; --sl-on:${theme.on}; --sl-card:${theme.card}; --sl-card-ink:${theme.cardInk}; }
  :root { --sl-head:'${theme.head}', serif; }
  * { box-sizing:border-box; }
  html { background:var(--sl-bg); }
  body { margin:0; min-height:100vh; overflow-x:hidden; font-family:Inter, system-ui, sans-serif; color:var(--sl-ink); background:${theme.pattern ? `${theme.pattern}, var(--sl-bg)` : "var(--sl-bg)"}; }
  img { max-width:100%; }
</style>
${runtime.style}
</head>
<body${mode ? ` ${MODE_ATTR}="${mode}"` : ""}>
${body}${song}
${runtime.scripts}
</body>
</html>`;
}
