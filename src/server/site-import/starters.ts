// Ready-made designs an admin can start a template from (Admin → Templates → New template).
// Each is a complete page whose personal parts are already marked with data-storyly-slot.

import "server-only";
import { BIRTHDAY_MAALKIN } from "./starter-birthday-maalkin";
import { MAALKIN_DIARY } from "./starter-maalkin-diary";

/** Neutral "add your photo" placeholder, embedded so starters work without uploads. */
const PHOTO_PLACEHOLDER =
  "data:image/svg+xml;base64," +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#e7e2d9"/><g fill="none" stroke="#a89f8f" stroke-width="10"><rect x="300" y="390" width="200" height="160" rx="18"/><circle cx="400" cy="470" r="42"/></g><text x="400" y="620" text-anchor="middle" font-family="Georgia,serif" font-size="34" fill="#8a816f">Add your photo</text></svg>`,
  ).toString("base64");


const BIRTHDAY = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Birthday Celebration</title>
<style>
  * { box-sizing:border-box; margin:0; }
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background:#111; color:#fff; }
  .pop { opacity:0; transform:scale(.96); animation:pop .7s cubic-bezier(.2,.7,.2,1) forwards; }
  .d1 { animation-delay:.12s } .d2 { animation-delay:.24s } .d3 { animation-delay:.36s }
  @keyframes pop { to { opacity:1; transform:none } }
  header { min-height:100vh; display:grid; place-items:center; text-align:center; padding:48px 24px;
    background: radial-gradient(circle at 20% 20%, #ff6b6b33, transparent 40%), radial-gradient(circle at 80% 30%, #ffd93d33, transparent 40%), radial-gradient(circle at 50% 90%, #6bcBff33, transparent 45%), #111; }
  .tag { display:inline-block; padding:8px 16px; border:1px solid #ffffff40; border-radius:999px; font-size:13px; letter-spacing:.2em; text-transform:uppercase; }
  h1 { font-size:clamp(48px, 11vw, 120px); line-height:.95; margin:24px 0 16px; font-weight:800; letter-spacing:-.03em; }
  .sub { font-size:20px; color:#ffffffb3; }
  .photo { width:min(420px, 84vw); aspect-ratio:1; object-fit:cover; border-radius:28px; display:block; margin:-80px auto 0; position:relative; box-shadow:0 30px 60px #0008; }
  section { max-width:620px; margin:0 auto; padding:72px 24px; text-align:center; }
  section p { font-size:20px; line-height:1.65; color:#ffffffcc; }
  .details { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-top:36px; }
  .detail { background:#1c1c1c; border:1px solid #2a2a2a; border-radius:18px; padding:20px; }
  .detail small { display:block; color:#ffffff80; font-size:12px; letter-spacing:.15em; text-transform:uppercase; }
  .detail strong { display:block; margin-top:6px; font-size:18px; }
  footer { text-align:center; padding:40px 24px 64px; color:#ffffff80; }
</style>
</head>
<body>
  <header>
    <div>
      <span class="tag pop" data-storyly-slot="occasion">Happy birthday</span>
      <h1 class="pop d1" data-storyly-slot="headline">Your name turns 25!</h1>
      <p class="sub pop d2" data-storyly-slot="tagline">Cake, music and every good thing for you.</p>
    </div>
  </header>
  <img class="photo pop d3" src="${PHOTO_PLACEHOLDER}" alt="Birthday photo" data-storyly-slot="photo">
  <section>
    <p data-storyly-slot="message">Make a big wish today. I hope this year is as kind to you as you are to everyone around you.</p>
    <div class="details">
      <div class="detail"><small>Your day</small><strong data-storyly-slot="date">20 June</strong></div>
      <div class="detail"><small>My wish for you</small><strong data-storyly-slot="time">Endless smiles</strong></div>
      <div class="detail"><small>With love</small><strong data-storyly-slot="place">Your favourite person</strong></div>
    </div>
  </section>
  <footer data-storyly-slot="sign-off">Happy birthday, once again!</footer>
</body>
</html>`;

const BLANK = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>New page</title>
<style>
  * { box-sizing:border-box; }
  body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color:#18181b; background:#fff; }
</style>
</head>
<body>
  <section style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:48px 24px;text-align:center">
    <h1 data-storyly-slot="title" data-storyly-label="Title" style="margin:0;font-size:56px;line-height:1.1">Your title here</h1>
    <p data-storyly-slot="message" data-storyly-label="Message" style="margin:0;max-width:560px;font-size:18px;line-height:1.7;opacity:.75">Start designing: add blocks from the Insert panel.</p>
  </section>
</body>
</html>`;

export const STARTERS = [
  {
    id: "blank",
    name: "Blank page",
    category: "Memories",
    description: "An empty page with a title and a message, to design from scratch in the editor.",
    html: BLANK,
  },
  {
    id: "birthday-night",
    name: "Birthday Night",
    category: "Birthday",
    description: "A bold birthday wish with a big headline, a photo, a message and three little notes.",
    html: BIRTHDAY,
  },
  {
    id: "birthday-maalkin",
    name: "Birthday — Maalkin Special",
    category: "Birthday",
    description:
      "A cute pastel Hinglish birthday wish: a 3D teddy to hug, a box of chocolates, a rose opening, photos and videos, a cake to blow out, a heartfelt apology, a reply that reaches you by email, a letter and fireworks.",
    html: BIRTHDAY_MAALKIN,
  },
  {
    id: "maalkin-diary",
    name: "Maalkin Ki Diary",
    category: "Birthday",
    description:
      "A premium, romantic Hinglish scrapbook: a leather diary that opens on a desk, a heartfelt apology that mends a torn page, an entry a pen writes, an album with bending pages, polaroids on a string, a pop-up birthday cake, a sealed love letter, promises, and a reply that reaches you by email.",
    html: MAALKIN_DIARY,
  },
] as const;

export type StarterId = (typeof STARTERS)[number]["id"];
