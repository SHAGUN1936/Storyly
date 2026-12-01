// Pictures and backgrounds for the "Maalkin" birthday page. The teddies, sweets and wide scenes are 3D models that
// were rendered once to small images in public/cute, so phones only have to move pictures. Colours are soft and
// dusty on purpose: nothing glaring.

/** Change this whenever a picture in public/cute changes: phones keep them for a week (see next.config). */
export const PICTURE_VERSION = 2;

/** Each picture in public/cute: [width, height]. */
const PICTURES: Record<string, [width: number, height: number]> = {
  balloon: [179, 380],
  bar: [236, 380],
  bear: [380, 349],
  bow: [380, 221],
  "box-back": [652, 761],
  "box-front": [652, 761],
  "box-lid": [652, 761],
  bunny: [278, 620],
  candy: [380, 275],
  cap: [380, 175],
  cat: [346, 620],
  cherry: [327, 380],
  "choco-0": [230, 206],
  "choco-1": [230, 230],
  "choco-2": [230, 230],
  "choco-3": [230, 231],
  "choco-4": [230, 230],
  "choco-5": [230, 230],
  "choco-6": [230, 225],
  "choco-7": [230, 335],
  "choco-cup": [230, 229],
  cloud: [380, 175],
  cup: [380, 341],
  cupcake: [295, 380],
  daisy: [375, 380],
  donut: [380, 366],
  gift: [329, 380],
  heart: [380, 350],
  icecream: [145, 380],
  lolly: [184, 380],
  macaron: [380, 296],
  paw: [275, 380],
  "peek-bunny": [299, 380],
  "peek-cat": [380, 334],
  peek: [380, 304],
  puff: [380, 175],
  rainbow: [380, 204],
  "scene-bakery": [1700, 462],
  "scene-candyland": [1700, 470],
  "scene-chocolate": [1700, 491],
  "scene-clouds": [1700, 531],
  "scene-meadow": [1700, 507],
  "scene-night": [1700, 504],
  "scene-sky": [1700, 264],
  "scene-toys": [1700, 497],
  star: [380, 374],
  strawberry: [258, 380],
  "teddy-wave": [429, 620],
  teddy: [381, 620],
};

/** One of the pictures. "eager" ones are needed straight away; the rest load as she gets near. */
export const art = (name: string, className = "", style = "", eager = false) => {
  const [width, height] = PICTURES[name];
  return `<img class="art${className && ` ${className}`}" src="/cute/${name}.webp?v=${PICTURE_VERSION}" width="${width}" height="${height}" alt="" aria-hidden="true" draggable="false"${eager ? "" : ' loading="lazy"'} decoding="async"${style && ` style="${style}"`}>`;
};

const HEART = "M0 -14C-8 -34 -42 -30 -38 -2C-36 16 -14 28 0 40C14 28 36 16 38 -2C42 -30 8 -34 0 -14Z";

// ---------- Chocolates for the box ----------

const CHOCOLATE_NAMES = [
  "Dil wali dark chocolate",
  "Strawberry truffle",
  "Hazelnut",
  "Sunehri chocolate",
  "White chocolate",
  "Caramel",
  "Teddy chocolate",
  "Chocolate strawberry",
];

export const CHOCOLATES = CHOCOLATE_NAMES.map((name, i) => ({
  name,
  html: `<button class="choco" type="button" data-name="${name}" aria-label="${name} khaiye"><svg viewBox="0 0 120 120" aria-hidden="true"><image href="/cute/choco-cup.webp?v=${PICTURE_VERSION}" x="2" y="2" width="116" height="116"/><g class="choco-top"><image href="/cute/choco-${i}.webp?v=${PICTURE_VERSION}" x="${i === 7 ? 16 : 20}" y="${i === 7 ? 4 : 20}" width="${i === 7 ? 88 : 80}" height="${i === 7 ? 104 : 80}"/></g></svg></button>`,
}));

// ---------- A scene behind each section ----------

type Item = [name: string, place: string, motion?: "bob" | "sway" | "drift" | "spin"];

const BUNTING = `<svg class="bunting" viewBox="0 0 800 90" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 8Q200 70 400 14T800 8" fill="none" stroke="#c58aa2" stroke-width="3"/>${[
  [40, 18], [110, 34], [180, 40], [250, 38], [320, 28], [390, 15], [460, 4], [530, -3], [600, -5], [670, -4], [740, 1],
]
  .map(([x, y], i) => `<path d="M${x} ${y}h46l-23 42z" fill="${["#dba0b4", "#ead18f", "#a5cfba", "#9dc0dc", "#b9abdc"][i % 5]}"/>`)
  .join("")}</svg>`;

/** Melted chocolate running down from the top of a section. */
const DRIP = `<svg class="drip" viewBox="0 0 800 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="drip-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d2a1d"/><stop offset="1" stop-color="#74452f"/></linearGradient></defs><path d="M0 0H800V58C786 58 784 96 766 96S748 52 730 52 712 128 692 128 674 62 654 62 634 84 616 84 600 50 580 50 562 142 540 142 520 60 500 60 482 100 464 100 446 54 426 54 408 118 388 118 370 64 350 64 334 90 316 90 300 48 280 48 262 136 240 136 222 58 204 58 188 94 170 94 152 52 134 52 116 122 96 122 78 60 60 60 44 86 28 86 14 56 0 56Z" fill="url(#drip-fill)"/><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".22"><path d="M86 84v22M232 94v28M308 66v12M380 84v20M456 74v14M532 96v30M684 86v26M760 70v14"/></g></svg>`;

/** Stars hanging on threads. */
const HANGING: [left: number, long: number, size: number][] = [
  [7, 90, 46],
  [21, 46, 30],
  [78, 60, 34],
  [92, 108, 48],
];
const THREADS = `<div class="threads">${HANGING.map(([left, long, size], i) => `<i style="left:${left}%;height:${long}px;--i:${i}">${art("star", "", `width:${size}px`)}</i>`).join("")}</div>`;

const EXTRAS = { bunting: BUNTING, drip: DRIP, threads: THREADS };

/** Sections with a wide 3D scene along the bottom. */
const LANDS: Record<string, string> = {
  gate: "sky",
  hero: "sky",
  alive: "bakery",
  chaand: "night",
  wrapped: "candyland",
  photos: "meadow",
  choco: "chocolate",
  balloons: "clouds",
  cake: "bakery",
  gift: "toys",
  letter: "meadow",
  finale: "toys",
};

/** The scene behind one section. Its colours and pattern are in SCENE_CSS. */
export const scene = (id: string, items: Item[], extra?: keyof typeof EXTRAS) => {
  const land = LANDS[id];
  const now = id === "gate" || id === "hero";
  // The wide scene takes the place of small pictures at the bottom
  const floating = items.filter(([, place]) => !land || !place.includes("bottom:"));
  return `<div class="scene scene-${id}" aria-hidden="true">${extra ? EXTRAS[extra] : ""}${floating.map(([name, place, motion]) => art(name, motion ?? "", place, now)).join("")}${land ? art(`scene-${land}`, "land", "", now) : ""}</div>`;
};

const tile = (size: number, drawing: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${drawing}</svg>`).replace(/'/g, "%27")}")`;

const smallHeart = (x: number, y: number, s: number, colour: string) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="${HEART}" fill="${colour}"/>`;

// Patterns are faint, so words stay easy to read
const HEARTS = tile(150, smallHeart(38, 38, 0.2, "#ffffff55") + smallHeart(112, 110, 0.28, "#ffffff4a"));
const DOTS =
  "radial-gradient(circle,rgba(255,255,255,.34) 5px,transparent 6px) 0 0/64px 64px,radial-gradient(circle,rgba(255,255,255,.28) 3px,transparent 4px) 32px 32px/64px 64px";
const STRIPES = "repeating-linear-gradient(90deg,rgba(255,255,255,.2) 0 28px,transparent 28px 56px)";
const FLOWERS = tile(
  170,
  [[44, 44], [128, 128]]
    .map(([x, y]) => `<g fill="#ffffff" opacity=".42">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${x}" cy="${y - 8}" r="6" transform="rotate(${a} ${x} ${y})"/>`).join("")}</g><circle cx="${x}" cy="${y}" r="4" fill="#d9ab5c" opacity=".6"/>`)
    .join(""),
);
const SPRINKLE_TILE = tile(
  190,
  [[26, 38, 20], [92, 20, 70], [150, 58, -30], [56, 100, -60], [124, 118, 15], [30, 160, 50], [166, 164, 80], [100, 172, -20]]
    .map(([x, y, turn], i) => `<rect x="${x}" y="${y}" width="13" height="4.500" rx="2.250" opacity=".5" transform="rotate(${turn} ${x} ${y})" fill="${["#d08aa3", "#d9b768", "#8fb3d1", "#a797cf", "#8fbda6"][i % 5]}"/>`)
    .join(""),
);
const STARS = tile(
  180,
  [[34, 46, 1.8], [104, 26, 1.1], [148, 88, 1.5], [68, 118, 1], [126, 152, 1.8], [20, 160, 1.2]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4e6bd"/>`)
    .join(""),
);
const gingham = (colour: string) =>
  `linear-gradient(90deg,${colour} 50%,transparent 0) 0 0/56px 56px,linear-gradient(${colour} 50%,transparent 0) 0 0/56px 56px`;

/** Soft pools of light over a faint pattern, over colours that change on the way down. */
const airy = (pattern: string, colours: string, tint = "190,160,215") =>
  `radial-gradient(70% 360px at 12% 370px,rgba(255,246,232,.4),transparent),radial-gradient(60% 520px at 100% 46%,rgba(${tint},.28),transparent),radial-gradient(70% 460px at 0 88%,rgba(255,246,232,.3),transparent),${pattern}${pattern && ","}linear-gradient(${colours})`;

/** Each section's top colour (also its edge), then its full background. */
const LOOKS: [id: string, top: string, background: string][] = [
  ["sorry", "#d7cfe6", airy(HEARTS, "#d7cfe6,#e4d0de")],
  ["teddy", "#ead0d6", airy(STRIPES, "#ead0d6,#e6c6cf", "205,150,175")],
  ["alive", "#cbdfd5", airy(DOTS, "#cbdfd5,#d3dfe8", "150,185,215")],
  ["chaand", "#544b86", `radial-gradient(70% 520px at 50% 46%,rgba(190,160,220,.42),transparent),radial-gradient(60% 380px at 0 390px,rgba(120,150,215,.3),transparent),${STARS},linear-gradient(#544b86,#453d76 55%,#6a5a96)`],
  ["wrapped", "#ead2d9", airy(gingham("rgba(200,125,150,.1)"), "#ead2d9,#e6d3de")],
  ["photos", "#ebdfc4", airy(FLOWERS, "#ebdfc4,#e0dfc9", "150,195,165")],
  ["choco", "#e9d6d3", airy(SPRINKLE_TILE, "#e9d6d3,#e5ccc9", "190,135,120")],
  ["dots", "#dbd3e8", airy(SPRINKLE_TILE, "#dbd3e8,#e6d2dd")],
  ["reasons", "#ccd9e8", airy(HEARTS, "#ccd9e8,#d9d1e6")],
  ["moments", "#ead5c8", airy(HEARTS, "#ead5c8,#e8d4da", "215,150,150")],
  ["video", "#cfdde7", airy(DOTS, "#cfdde7,#dcd5e8")],
  ["balloons", "#c3d7e6", airy("", "#c3d7e6,#dcd2e4 60%,#e6d2dc", "170,190,230")],
  ["cake", "#e8cfd8", airy(STRIPES, "#e8cfd8,#ebdccb", "215,160,150")],
  ["gift", "#d0e1d8", airy(gingham("rgba(110,165,140,.11)"), "#d0e1d8,#e3d6d8", "150,190,175")],
  ["coupons", "#ebdfc2", airy(HEARTS, "#ebdfc2,#e8d4cb", "220,165,140")],
  ["openwhen", "#d8d0e7", airy(FLOWERS, "#d8d0e7,#e5d2de")],
  ["letter", "#e8cfd8", airy(HEARTS, "#e8cfd8,#e2dcc9", "215,155,170")],
  ["mausam", "#c8d9e7", airy("", "#c8d9e7,#dad2e5 60%,#e6d2dc")],
  ["wish", "#ead8c9", airy(HEARTS, "#ead8c9,#e6d0d9", "215,155,150")],
  ["finale", "#cfc5e1", airy(HEARTS, "#cfc5e1,#e2cbda 55%,#ead3cf")],
];

const edge = (path: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="40" viewBox="0 0 240 40">${path}</svg>`)}")`;
const SCALLOPS = edge(`<path d="M0 40a30 34 0 0 1 60 0a30 34 0 0 1 60 0a30 34 0 0 1 60 0a30 34 0 0 1 60 0z"/>`);
const CLOUDS = edge(`<path d="M0 41V30a24 20 0 0 1 44-8a34 26 0 0 1 60 2a22 17 0 0 1 38 2a32 25 0 0 1 58-4a24 18 0 0 1 40 8v11z"/>`);
const WAVES = edge(`<path d="M0 41V20Q30 0 60 20T120 20T180 20T240 20V41z"/>`);

export const SCENE_CSS = `
  .scene{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
  :where(.art){height:auto}
  .art{display:block;-webkit-user-select:none;user-select:none;-webkit-user-drag:none}
  .scene>.art{position:absolute;max-width:none}
  .scene .land{left:50%;bottom:0;width:100%;min-width:820px;max-width:1500px;translate:-50% 1px}
  @media (min-width:1500px){.scene .land{-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}}
  /* Room for the wide scene, unless her own photo covers it */
  section:has(>.scene>.land):not(:has(>.bg :is(video,img:not([src^="data:"])))){padding-bottom:clamp(262px,29vw,440px)}
  .scene.away *,.locked body>:not(.gate) .scene *{animation-play-state:paused!important}
  .bob{animation:bob-art 5.4s ease-in-out infinite}
  .sway{transform-origin:50% 100%;animation:sway-art 6s ease-in-out infinite}
  .spin{animation:turn 34s linear infinite}
  .drift{animation:drift-art 18s ease-in-out infinite alternate}
  @keyframes bob-art{50%{transform:translateY(-12px) rotate(3deg)}}
  @keyframes sway-art{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
  @keyframes drift-art{from{transform:translateX(-20px)}to{transform:translateX(30px)}}
  .bunting,.drip{position:absolute;left:0;top:0;width:100%;min-width:800px;height:auto}
  .bunting{top:14px}
  .drip{height:150px}
  .threads i{position:absolute;top:0;width:1px;background:rgba(244,230,189,.5);transform-origin:50% 0;animation:sway-art 6s ease-in-out infinite;animation-delay:calc(var(--i)*-1.7s)}
  .threads .art{position:absolute;left:0;top:100%;max-width:none;translate:-50% -6px}
  #choco{padding-top:200px}
  /* Each section's top edge lies over the one before it */
  section::before{content:"";position:absolute;z-index:-1;left:0;right:0;bottom:calc(100% - 1px);height:40px;background:var(--top,transparent);pointer-events:none;
    -webkit-mask:${SCALLOPS} 50% 100%/240px 40px repeat-x;mask:${SCALLOPS} 50% 100%/240px 40px repeat-x}
  section:nth-of-type(3n)::before{-webkit-mask-image:${CLOUDS};mask-image:${CLOUDS}}
  section:nth-of-type(3n+1)::before{-webkit-mask-image:${WAVES};mask-image:${WAVES}}
  #choco::before{background:#4d2a1d}
  #sorry::before{display:none}
  ${LOOKS.map(([id, top, background]) => `#${id}{--top:${top}}\n  .scene-${id}{background:${background}}`).join("\n  ")}
  .scene-hero,.scene-gate{background:radial-gradient(80% 420px at 50% 30%,rgba(255,244,228,.7),transparent),radial-gradient(60% 420px at 100% 62%,rgba(225,170,190,.3),transparent),linear-gradient(#b9cfe3,#cfc7e2 36%,#e4cbd8 72%,#ead8d8)}`;

// ---------- Small pictures for the page's own photo spots (each under 2000 characters) ----------

const picture = (background: string, drawing: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 200 250"><path fill="${background}" d="M0 0h200v250H0z"/>${drawing}</svg>`)}`;

const plainHeart = (x: number, y: number, s: number, colour: string) =>
  `<path transform="translate(${x} ${y})scale(${s})" fill="${colour}" d="${HEART}"/>`;

/** Turned into dots, so bold shapes and strong colours. */
export const DOT_PICTURES = [
  picture(
    "#dda0b4",
    `<g fill="#d0935f"><circle cx="48" cy="66" r="27"/><circle cx="152" cy="66" r="27"/><ellipse cx="100" cy="118" rx="76" ry="68"/></g><g fill="#d9839f"><circle cx="48" cy="66" r="14"/><circle cx="152" cy="66" r="14"/><circle cx="46" cy="138" r="11"/><circle cx="154" cy="138" r="11"/></g><ellipse cx="100" cy="142" rx="34" ry="26" fill="#ffe9c9"/><g fill="#2b1216"><circle cx="70" cy="112" r="9"/><circle cx="130" cy="112" r="9"/><ellipse cx="100" cy="130" rx="11" ry="8"/></g>${plainHeart(100, 212, 0.6, "#a83a63")}`,
  ),
  picture("#9dbfda", `${plainHeart(100, 118, 2.1, "#c9537f")}${plainHeart(100, 118, 1.5, "#dd93ae")}${plainHeart(100, 118, 0.8, "#e3c06a")}`),
  picture(
    "#b3a5d8",
    `<path d="M48 136h104l-16 86H64z" fill="#6d9fc6"/><path d="M36 140c-8-30 16-38 22-38-2-26 24-34 42-30 18-4 44 4 42 30 6 0 30 8 22 38z" fill="#d4769a"/><circle cx="100" cy="60" r="18" fill="#d8143f"/><g fill="#ffe16b"><circle cx="66" cy="122" r="6"/><circle cx="100" cy="100" r="6"/><circle cx="134" cy="122" r="6"/></g>`,
  ),
];

/** Shown where a photo or video can go. */
export const PHOTO_SPOT = picture(
  "#ecd5dc",
  `<g fill="#fff"><circle cx="40" cy="40" r="10"/><circle cx="160" cy="60" r="7"/><circle cx="34" cy="206" r="7"/><circle cx="168" cy="212" r="11"/></g><g fill="#e3b184"><circle cx="72" cy="80" r="13"/><circle cx="128" cy="80" r="13"/><ellipse cx="100" cy="104" rx="38" ry="33"/></g><ellipse cx="100" cy="115" rx="16" ry="12" fill="#fff3df"/><g fill="#4b2233"><circle cx="85" cy="101" r="4"/><circle cx="115" cy="101" r="4"/><ellipse cx="100" cy="110" rx="5" ry="3.500"/></g>${plainHeart(100, 148, 0.4, "#cf7090")}<text x="100" y="190" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#a33c6b">Photo ya video daaliye</text>`,
);

/** The editor shows this where a section's own photo can go; the live page shows the drawn scene. */
export const NO_PHOTO =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1600"><path fill="#b5557c" d="M435 40h30v45h45v30h-45v45h-30v-45h-45V85h45z"/></svg>`,
  );
