// Ready-made pages for building a wish by hand: in the template editor (Pages → Add page) and when a new
// template is started from scratch (Admin → Templates → Create in editor).
//
// Everything personal is marked as an editable part, so people who use the template only change details.
// Colours come from the page's :root variables (--sl-bg, --sl-ink, --sl-accent…), with fallbacks,
// so a layout also looks right when added to another template.

import { BLOCK_IMAGE } from "./blocks";

export type LayoutTools = {
  /** Marks an element as a part users can change: `<p ${slot("title", "Title")}>`. */
  slot: (key: string, label: string) => string;
  /** A name no other element of the document has, for show/hide actions. */
  key: (name: string) => string;
  /** The page after this one, if known: buttons can lead there. */
  next?: string;
  /** The first page. */
  first?: string;
};

export type PageLayout = {
  id: string;
  label: string;
  hint: string;
  build: (tools: LayoutTools) => string;
  countdown?: boolean;
};

const HEAD = "font-family:var(--sl-head,inherit)";
const ACCENT = "var(--sl-accent,#e0567a)";
const ON = "var(--sl-on,#fff)";
const CARD = "background:var(--sl-card,#fff);color:var(--sl-card-ink,#2b2024)";
const SHADOW = "box-shadow:0 18px 40px rgba(60,20,40,.16)";

const section = (inner: string, style = "") =>
  `<section style="box-sizing:border-box;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:72px 24px;text-align:center;${style}">${inner}</section>`;

const small = (attrs: string, text: string) =>
  `<p ${attrs} style="margin:0;font-size:13px;letter-spacing:.16em;text-transform:uppercase;opacity:.65">${text}</p>`;
const title = (attrs: string, text: string, size = "clamp(34px,9vw,54px)") =>
  `<h2 ${attrs} style="margin:0;max-width:620px;${HEAD};font-size:${size};line-height:1.15">${text}</h2>`;
const words = (attrs: string, text: string) =>
  `<p ${attrs} style="margin:0;max-width:480px;font-size:17px;line-height:1.75;opacity:.82">${text}</p>`;
const photo = (attrs: string, style: string) =>
  `<img ${attrs} src="${BLOCK_IMAGE}" alt="Photo" style="display:block;object-fit:cover;${style}">`;
const buttonStyle = `display:inline-block;padding:15px 30px;border:0;border-radius:999px;background:${ACCENT};color:${ON};font-family:inherit;font-size:16px;font-weight:600;line-height:1;text-decoration:none;cursor:pointer;${SHADOW}`;
const goTo = (target: string | undefined, attrs: string, text: string) =>
  `<a href="#" ${target ? `data-storyly-action="page" data-storyly-target="${target}" ` : ""}style="${buttonStyle}"><span ${attrs}>${text}</span></a>`;

const polaroid = (t: LayoutTools, n: number, tilt: number) =>
  `<figure style="margin:0;width:min(210px,62vw);padding:10px 10px 12px;${CARD};${SHADOW};rotate:${tilt}deg">${photo(t.slot(`photo${n}`, `Photo ${n}`), "width:100%;aspect-ratio:1")}<figcaption ${t.slot(`caption${n}`, `Caption ${n}`)} style="margin-top:10px;font-family:'Caveat',cursive;font-size:23px;line-height:1.2">${["That day", "My favourite", "Always us"][n - 1] ?? "Us"}</figcaption></figure>`;

/** A button that shows what is hidden under it. */
const reveal = (t: LayoutTools, button: string, hidden: string, burst: string) => {
  const key = t.key("reveal");
  return `<button type="button" data-storyly-action="toggle" data-storyly-target="${key}" data-storyly-burst="${burst}" style="${buttonStyle}">${button}</button><div data-storyly-key="${key}" data-storyly-hidden data-storyly-anim="pop" style="display:flex;flex-direction:column;align-items:center;gap:14px">${hidden}</div>`;
};

export const PAGE_LAYOUTS: PageLayout[] = [
  {
    id: "cover",
    label: "Cover",
    hint: "Their name, a big title and a button",
    build: (t) =>
      section(
        `${small(t.slot("kicker", "Small line on top"), "A little something for")}<p data-storyly-recipient style="margin:0;font-size:22px;font-weight:600;color:${ACCENT}">Their name</p>${title(t.slot("title", "Big title"), "Happy you day", "clamp(44px,13vw,86px)")}${words(t.slot("line", "Line under the title"), "I made this just for you. Take your time with it.")}${goTo(t.next, t.slot("button", "Button text"), "Open it 💌")}`,
      ),
  },
  {
    id: "photo",
    label: "Photo and words",
    hint: "One big photo with a message",
    build: (t) =>
      section(
        `${photo(t.slot("photo", "Photo"), `width:min(380px,100%);aspect-ratio:4/5;border-radius:24px;${SHADOW}`)}${title(t.slot("title", "Title"), "This smile", "34px")}${words(t.slot("words", "Message"), "Tell them why this photo matters to you.")}`,
      ),
  },
  {
    id: "polaroids",
    label: "Polaroids",
    hint: "Three tilted photos with captions",
    build: (t) =>
      section(
        `${title(t.slot("title", "Title"), "Little moments", "36px")}<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:22px;max-width:760px">${polaroid(t, 1, -4)}${polaroid(t, 2, 3)}${polaroid(t, 3, -2)}</div>`,
      ),
  },
  {
    id: "letter",
    label: "Letter",
    hint: "A long message on paper",
    build: (t) =>
      section(
        `<div style="box-sizing:border-box;width:min(520px,100%);padding:36px 28px;border-radius:8px;text-align:left;${CARD};${SHADOW}"><p ${t.slot("greeting", "Greeting")} style="margin:0 0 16px;font-family:'Caveat',cursive;font-size:32px">My dearest,</p><p ${t.slot("letter", "Letter")} style="margin:0;font-size:17px;line-height:1.9">Write everything you want to say. Take as many lines as you like.</p><p ${t.slot("sign", "Your sign off")} style="margin:24px 0 0;text-align:right;font-family:'Caveat',cursive;font-size:28px">Yours, always</p></div>`,
      ),
  },
  {
    id: "gallery",
    label: "Gallery",
    hint: "Four photos in a grid",
    build: (t) =>
      section(
        `${title(t.slot("title", "Title"), "Our gallery", "36px")}<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(460px,100%)">${[1, 2, 3, 4].map((n) => photo(t.slot(`photo${n}`, `Photo ${n}`), "width:100%;aspect-ratio:1;border-radius:16px")).join("")}</div>`,
      ),
  },
  {
    id: "reasons",
    label: "Reasons",
    hint: "Four things you love about them",
    build: (t) =>
      section(
        `${title(t.slot("title", "Title"), "Why you are special", "34px")}<div style="display:grid;gap:12px;width:min(440px,100%)">${[
          "The way you laugh.",
          "How you remember small things.",
          "You make ordinary days fun.",
          "You are simply you.",
        ]
          .map(
            (reason, i) =>
              `<div data-storyly-anim="slide-up" data-storyly-anim-on="scroll" style="--sl-delay:${i * 0.15}s;display:flex;align-items:center;gap:14px;padding:16px 18px;border-radius:18px;text-align:left;${CARD};${SHADOW}"><b style="flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:99px;background:${ACCENT};color:${ON}">${i + 1}</b><span ${t.slot(`reason${i + 1}`, `Reason ${i + 1}`)}>${reason}</span></div>`,
          )
          .join("")}</div>`,
      ),
  },
  {
    id: "timeline",
    label: "Our timeline",
    hint: "Three dates of your story",
    build: (t) =>
      section(
        `${title(t.slot("title", "Title"), "How we got here", "34px")}<div style="display:grid;gap:22px;width:min(440px,100%);text-align:left">${[
          ["The first hello", "The day it all started."],
          ["That one trip", "Still laughing about it."],
          ["Today", "And so much more to come."],
        ]
          .map(
            ([head, line], i) =>
              `<div style="padding-left:18px;border-left:3px solid ${ACCENT}"><p ${t.slot(`when${i + 1}`, `Date ${i + 1}`)} style="margin:0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.6">Date ${i + 1}</p><h3 ${t.slot(`head${i + 1}`, `Heading ${i + 1}`)} style="margin:4px 0;${HEAD};font-size:23px">${head}</h3><p ${t.slot(`line${i + 1}`, `Line ${i + 1}`)} style="margin:0;line-height:1.7;opacity:.8">${line}</p></div>`,
          )
          .join("")}</div>`,
      ),
  },
  {
    id: "quote",
    label: "Big line",
    hint: "One sentence that says it all",
    build: (t) =>
      section(
        `<span aria-hidden="true" style="font-size:80px;line-height:.5;color:${ACCENT}">“</span>${title(t.slot("quote", "Your line"), "Some people make life softer just by being in it.", "clamp(28px,7vw,44px)")}${words(t.slot("by", "Under the line"), "That is you.")}`,
      ),
  },
  {
    id: "wish",
    label: "Make a wish",
    hint: "A cake, a button and confetti",
    build: (t) =>
      section(
        `<p aria-hidden="true" data-storyly-anim="float" style="margin:0;font-size:96px;line-height:1">🎂</p>${title(t.slot("title", "Title"), "Make a wish", "40px")}${words(t.slot("line", "Line"), "Close your eyes, think of it, then press the button.")}${reveal(t, "I made my wish ✨", words(t.slot("after", "Message after the wish"), "I hope it comes true. Every single bit of it."), "confetti")}`,
      ),
  },
  {
    id: "surprise",
    label: "Surprise box",
    hint: "Press the gift to see a photo",
    build: (t) =>
      section(
        `<p aria-hidden="true" data-storyly-anim="sway" style="margin:0;font-size:96px;line-height:1">🎁</p>${title(t.slot("title", "Title"), "There is something inside", "34px")}${reveal(t, "Open the gift", `${photo(t.slot("photo", "Surprise photo"), `width:min(300px,100%);aspect-ratio:1;border-radius:20px;${SHADOW}`)}${words(t.slot("after", "Surprise message"), "Surprise! This one is my favourite of you.")}`, "hearts")}`,
      ),
  },
  {
    id: "countdown",
    label: "Countdown",
    hint: "Days left to the big day",
    countdown: true,
    build: (t) => {
      const when = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
      const unit = (label: string) =>
        `<div style="min-width:68px;padding:14px 8px;border-radius:16px;${CARD};${SHADOW}"><div data-unit style="font-size:30px;font-weight:700;line-height:1">00</div><div style="margin-top:6px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;opacity:.65">${label}</div></div>`;
      return section(
        `${title(t.slot("title", "Title"), "Almost your day", "36px")}<div data-storyly-countdown="${when}T00:00" style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px">${["Days", "Hours", "Minutes", "Seconds"].map(unit).join("")}</div>${words(t.slot("line", "Line"), "I am counting every second of it.")}`,
      );
    },
  },
  {
    id: "video",
    label: "Video",
    hint: "A YouTube or Vimeo video",
    build: (t) =>
      section(
        `${title(t.slot("title", "Title"), "Press play", "36px")}<div data-storyly-video="" style="width:min(560px,100%);aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#111;${SHADOW}"><iframe src="" style="width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>${words(t.slot("line", "Line"), "This one still makes me smile.")}`,
      ),
  },
  {
    id: "ending",
    label: "Last page",
    hint: "Say goodbye, watch again",
    build: (t) =>
      section(
        `<p aria-hidden="true" data-storyly-anim="heartbeat" style="margin:0;font-size:72px;line-height:1">❤️</p>${title(t.slot("title", "Title"), "That's all, for now", "38px")}${words(t.slot("line", "Last message"), "Thank you for being you.")}${t.first ? goTo(t.first, t.slot("button", "Button text"), "See it again") : ""}`,
      ),
  },
  {
    id: "blank",
    label: "Blank page",
    hint: "Add anything from the Insert panel",
    build: (t) =>
      section(
        `${title(t.slot("title", "Title"), "A new page", "40px")}${words(t.slot("line", "Text"), "Add photos, words and more from the Insert panel.")}`,
      ),
  },
];

export const layoutById = (id: string) =>
  PAGE_LAYOUTS.find((l) => l.id === id) ?? PAGE_LAYOUTS[PAGE_LAYOUTS.length - 1];
