// Blocks that can be added to a page from the editor's Insert panel.
// Plain HTML with inline styles, so they look right inside any template and keep the page's fonts.
// An element marked data-sl-part="Label" becomes a part users can change, and "{key}" a name of its own.

export type BlockGroup = "Wishes" | "Basics" | "Layout" | "Smart";

export type Block = {
  id: string;
  label: string;
  group: BlockGroup;
  html: string;
  /** The countdown needs its script added to the page. */
  countdown?: boolean;
};

/** Grey "Photo" placeholder until an image is chosen. */
export const BLOCK_IMAGE =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="#e4e4e7"/><path d="M520 470l70-90 60 70 40-45 90 105H520z" fill="#a1a1aa"/><circle cx="560" cy="350" r="28" fill="#a1a1aa"/></svg>`,
  );

const IMAGE = BLOCK_IMAGE;

const PILL =
  "display:inline-block;padding:15px 30px;border:0;border-radius:999px;background:var(--sl-accent,#e0567a);color:var(--sl-on,#fff);font-family:inherit;font-size:16px;font-weight:600;cursor:pointer";
const PAPER =
  "background:var(--sl-card,#fff);color:var(--sl-card-ink,#2b2024);box-shadow:0 16px 36px rgba(60,20,40,.16)";
const polaroid = (tilt: number) =>
  `<figure style="margin:0;width:min(220px,64vw);padding:10px 10px 12px;rotate:${tilt}deg;${PAPER}"><img data-sl-part="Photo" src="${IMAGE}" alt="Photo" style="display:block;width:100%;aspect-ratio:1;object-fit:cover"><figcaption data-sl-part="Caption" style="margin-top:10px;text-align:center;font-family:'Caveat',cursive;font-size:23px">That day</figcaption></figure>`;

const box = (inner: string, style = "") =>
  `<div style="padding:24px;border:1px solid rgba(0,0,0,.1);border-radius:16px;${style}">${inner}</div>`;

const inAWeek = () => {
  const d = new Date(Date.now() + 7 * 864e5);
  d.setHours(18, 0, 0, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T18:00`;
};

const countdownUnit = (label: string) =>
  `<div style="min-width:72px;padding:14px 10px;border-radius:14px;background:rgba(0,0,0,.06);text-align:center"><div data-unit style="font-size:32px;font-weight:700;line-height:1">00</div><div style="margin-top:6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.7">${label}</div></div>`;

export const BLOCKS: Block[] = [
  {
    id: "polaroid",
    label: "Polaroid",
    group: "Wishes",
    html: `<div style="display:flex;justify-content:center;margin:24px auto">${polaroid(-3)}</div>`,
  },
  {
    id: "photo-pair",
    label: "Two polaroids",
    group: "Wishes",
    html: `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:18px;margin:24px auto">${polaroid(-5)}${polaroid(4)}</div>`,
  },
  {
    id: "sticky",
    label: "Sticky note",
    group: "Wishes",
    html: `<div style="width:min(260px,80vw);margin:24px auto;padding:26px 20px;rotate:-2deg;background:#fff1a8;color:#3f3418;box-shadow:0 14px 28px rgba(0,0,0,.18);text-align:center"><p data-sl-part="Note" style="margin:0;font-family:'Caveat',cursive;font-size:27px;line-height:1.3">Don't forget: you are loved.</p></div>`,
  },
  {
    id: "letter",
    label: "Letter",
    group: "Wishes",
    html: `<div style="box-sizing:border-box;width:min(520px,calc(100% - 32px));margin:32px auto;padding:34px 26px;border-radius:8px;text-align:left;${PAPER}"><p data-sl-part="Greeting" style="margin:0 0 14px;font-family:'Caveat',cursive;font-size:30px">My dearest,</p><p data-sl-part="Letter" style="margin:0;font-size:17px;line-height:1.9">Write everything you want to say.</p><p data-sl-part="Sign off" style="margin:22px 0 0;text-align:right;font-family:'Caveat',cursive;font-size:27px">Yours, always</p></div>`,
  },
  {
    id: "reveal",
    label: "Tap to reveal",
    group: "Wishes",
    html: `<div style="display:flex;flex-direction:column;align-items:center;gap:16px;margin:32px auto;padding:0 24px;text-align:center"><button type="button" data-storyly-action="toggle" data-storyly-target="{key}" data-storyly-burst="hearts" style="${PILL}">Tap for a secret</button><p data-storyly-key="{key}" data-storyly-hidden data-storyly-anim="pop" data-sl-part="Secret message" style="margin:0;max-width:420px;font-size:20px;line-height:1.6">You are my favourite person.</p></div>`,
  },
  {
    id: "celebrate",
    label: "Confetti button",
    group: "Wishes",
    html: `<div style="text-align:center;margin:28px auto"><button type="button" data-storyly-burst="confetti" style="${PILL}"><span data-sl-part="Button text">Celebrate 🎉</span></button></div>`,
  },
  {
    id: "big-emoji",
    label: "Big emoji",
    group: "Wishes",
    html: `<p data-sl-part="Emoji" data-storyly-anim="float" style="margin:16px auto;text-align:center;font-size:84px;line-height:1">🧸</p>`,
  },
  {
    id: "signature",
    label: "Signature",
    group: "Wishes",
    html: `<p data-sl-part="Signature" style="margin:24px auto;text-align:center;font-family:'Caveat',cursive;font-size:34px">With love, from me</p>`,
  },
  {
    id: "heading",
    label: "Heading",
    group: "Basics",
    html: `<h2 data-sl-part="Heading" style="margin:0 0 12px;font-size:40px;line-height:1.15;font-weight:700">Add a heading</h2>`,
  },
  {
    id: "subheading",
    label: "Subheading",
    group: "Basics",
    html: `<h3 data-sl-part="Subheading" style="margin:0 0 8px;font-size:22px;line-height:1.3;font-weight:600">Add a subheading</h3>`,
  },
  {
    id: "text",
    label: "Paragraph",
    group: "Basics",
    html: `<p data-sl-part="Text" style="margin:0 0 16px;font-size:17px;line-height:1.7">Write something here. Double-click to edit this text.</p>`,
  },
  {
    id: "button",
    label: "Button",
    group: "Basics",
    html: `<a href="#" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#111;color:#fff;font-weight:600;text-decoration:none">Click here</a>`,
  },
  {
    id: "image",
    label: "Image",
    group: "Basics",
    html: `<img data-sl-part="Photo" src="${IMAGE}" alt="Photo" style="display:block;width:100%;max-width:720px;height:auto;border-radius:16px;margin:0 auto">`,
  },
  {
    id: "quote",
    label: "Quote",
    group: "Basics",
    html: `<blockquote style="margin:24px auto;max-width:640px;padding-left:20px;border-left:3px solid currentColor;font-size:22px;line-height:1.5;font-style:italic">“A few words that matter.”</blockquote>`,
  },
  {
    id: "list",
    label: "List",
    group: "Basics",
    html: `<ul style="margin:0 0 16px;padding-left:22px;line-height:1.9"><li>First point</li><li>Second point</li><li>Third point</li></ul>`,
  },
  {
    id: "divider",
    label: "Divider",
    group: "Basics",
    html: `<hr style="margin:32px auto;max-width:720px;border:0;border-top:1px solid rgba(0,0,0,.15)">`,
  },
  { id: "spacer", label: "Spacer", group: "Basics", html: `<div style="height:64px"></div>` },

  {
    id: "section",
    label: "Section",
    group: "Layout",
    html: `<section style="padding:80px 24px;text-align:center"><div style="max-width:720px;margin:0 auto"><h2 style="margin:0 0 12px;font-size:36px;font-weight:700">New section</h2><p style="margin:0;font-size:17px;line-height:1.7;opacity:.8">Add your content here.</p></div></section>`,
  },
  {
    id: "two-columns",
    label: "Two columns",
    group: "Layout",
    html: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px;max-width:960px;margin:32px auto;padding:0 24px">${box('<h3 style="margin:0 0 8px">Left</h3><p style="margin:0">Text for the left column.</p>')}${box('<h3 style="margin:0 0 8px">Right</h3><p style="margin:0">Text for the right column.</p>')}</div>`,
  },
  {
    id: "three-columns",
    label: "Three columns",
    group: "Layout",
    html: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;max-width:1080px;margin:32px auto;padding:0 24px">${["One", "Two", "Three"].map((t) => box(`<h3 style="margin:0 0 8px">${t}</h3><p style="margin:0">A short line of text.</p>`)).join("")}</div>`,
  },
  {
    id: "card",
    label: "Card",
    group: "Layout",
    html: box(
      `<h3 style="margin:0 0 8px;font-size:22px">Card title</h3><p style="margin:0;line-height:1.7">Some details about this.</p>`,
      "max-width:480px;margin:24px auto;background:#fff;color:#111;box-shadow:0 10px 30px rgba(0,0,0,.08)",
    ),
  },
  {
    id: "image-text",
    label: "Image + text",
    group: "Layout",
    html: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:32px;align-items:center;max-width:1000px;margin:48px auto;padding:0 24px"><img data-sl-part="Photo" src="${IMAGE}" alt="Photo" style="width:100%;height:auto;border-radius:16px"><div><h2 data-sl-part="Heading" style="margin:0 0 12px;font-size:32px">A moment to remember</h2><p data-sl-part="Story" style="margin:0;line-height:1.7">Tell the story behind this photo.</p></div></div>`,
  },

  {
    id: "countdown",
    label: "Countdown",
    group: "Smart",
    countdown: true,
    html: `<div data-storyly-countdown="${inAWeek()}" style="display:flex;justify-content:center;flex-wrap:wrap;gap:12px;margin:32px auto">${["Days", "Hours", "Minutes", "Seconds"].map(countdownUnit).join("")}</div>`,
  },
  {
    id: "map",
    label: "Map",
    group: "Smart",
    html: `<div data-storyly-map="India Gate, New Delhi" style="max-width:720px;margin:32px auto;border-radius:16px;overflow:hidden;aspect-ratio:16/10"><iframe src="https://www.google.com/maps?q=India%20Gate%2C%20New%20Delhi&output=embed" style="width:100%;height:100%;border:0" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>`,
  },
  {
    id: "video",
    label: "Video",
    group: "Smart",
    html: `<div data-storyly-video="" style="max-width:720px;margin:32px auto;border-radius:16px;overflow:hidden;aspect-ratio:16/9;background:#111"><iframe src="" style="width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`,
  },
  {
    id: "gallery",
    label: "Gallery",
    group: "Smart",
    html: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;max-width:1000px;margin:32px auto;padding:0 24px">${[1, 2, 3, 4, 5, 6].map((i) => `<img data-sl-part="Gallery photo" src="${IMAGE}" alt="Photo ${i}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px">`).join("")}</div>`,
  },
  {
    id: "music",
    label: "Music player",
    group: "Smart",
    html: `<button type="button" data-storyly-music="" aria-label="Play music" style="position:fixed;right:20px;bottom:20px;z-index:50;display:flex;align-items:center;gap:8px;padding:12px 18px;border:0;border-radius:999px;background:#111;color:#fff;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.25)"><span class="sl-off">♪ Play music</span><span class="sl-on">❚❚ Pause</span></button>`,
  },
  {
    id: "timeline",
    label: "Timeline",
    group: "Layout",
    html: `<div style="max-width:640px;margin:48px auto;padding:0 24px">${[
      ["How it began", "The first chapter of the story."],
      ["The big moment", "Something worth remembering."],
      ["Today", "Where the story is now."],
    ]
      .map(
        ([t, d], i) =>
          `<div style="display:grid;grid-template-columns:28px 1fr;gap:16px;padding-bottom:28px"><div style="display:flex;flex-direction:column;align-items:center"><span style="width:14px;height:14px;margin-top:6px;border-radius:999px;background:currentColor"></span>${i < 2 ? '<span style="flex:1;width:2px;margin-top:6px;background:currentColor;opacity:.2"></span>' : ""}</div><div><p style="margin:0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.6">Year</p><h3 style="margin:4px 0 6px;font-size:20px">${t}</h3><p style="margin:0;line-height:1.7;opacity:.8">${d}</p></div></div>`,
      )
      .join("")}</div>`,
  },
  {
    id: "social",
    label: "Social links",
    group: "Basics",
    html: `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:32px auto">${["Instagram", "WhatsApp", "Email"].map((n) => `<a href="#" target="_blank" rel="noopener" style="padding:10px 18px;border:1px solid currentColor;border-radius:999px;font-size:14px;font-weight:600;text-decoration:none;color:inherit">${n}</a>`).join("")}</div>`,
  },
];

/** "https://youtu.be/abc" or a watch link -> an embeddable link. Other links are used as they are. */
export function toEmbedUrl(url: string) {
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vimeo = u.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return /^https:\/\//.test(u) ? u : "";
}

export const mapEmbedUrl = (place: string) =>
  `https://www.google.com/maps?q=${encodeURIComponent(place.trim())}&output=embed`;
