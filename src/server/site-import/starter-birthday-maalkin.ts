// The opening: a gift box opens, a teddy comes out holding her name on a heart, and the page is inside that heart.
//
// "Maalkin" birthday starter: a cute pastel, Hinglish birthday page with lots of small surprises (a fluffy 3D teddy
// to hug, a box of chocolates to eat, balloons to pop, a live "time alive" counter, Birthday Wrapped cards, carousel,
// flip cards, cake with candles to blow out, a heartfelt apology that mends a broken heart with gold, a paint splash
// that opens into pictures made of dots, scratch cards, coupons, letters for later, hidden hearts, a letter and fireworks).
// Every section has its own drawn scene behind it (maalkin-art.ts).
//
// The name is data-storyly-recipient: it comes from the page itself and is locked, so it is not an editable part.
//
// Rules this page follows so it works with the editor and slots:
// - Every personal text/photo carries data-storyly-slot (+ data-storyly-label). Slotted elements hold only text.
// - Without scripts (the editor canvas) everything is visible and editable; the effects only switch on
//   when the page's script adds the "js" class to <html>.
// - Photo spots are <img data-storyly-media>: a photo or a video can go in (see setMedia in lib/site-template),
//   and the script swaps in the <video>. Every section has one as an optional full-screen background;
//   until it is filled in, the section's drawn scene shows instead.
// - The song is data-storyly-music (editor) or the song-link slot (page form).
//   The site runtime plays the song when the editor added it; otherwise this page's own script does.
// - Parts that can be switched off are data-storyly-feature (editor, Features panel). Settings with no visible text
//   are data-storyly-input: a song, a font or a choice. data-storyly-group only groups fields in the form.
// - The document is a String.raw template: no backticks and no dollar-brace inside it.

import { PICTURE_VERSION, CHOCOLATES, DOT_PICTURES, NO_PHOTO, PHOTO_SPOT, SCENE_CSS, art, scene } from "./maalkin-art";

/**
 * Chopin's Nocturne Op. 9 No. 2, from Musopen's Complete Chopin Collection: https://archive.org/details/musopen-chopin
 * It is CC0, so the page needs no credit line. (A song chosen in the form may need one; the page then shows it.)
 */
const SONG = "https://archive.org/download/musopen-chopin/NocturneOp9No2.mp3#t=1&v=60";

/** A section's optional full-screen background. */
const background = (id: string, label: string, src: string = NO_PHOTO) =>
  `<div class="bg"><img src="${src}" alt="" data-storyly-media="" data-storyly-slot="bg-${id}" data-storyly-label="Background: ${label} (photo/video)"></div>`;

/** A setting (not shown on the page) that the page's script reads. */
const setting = (id: string, label: string, value: string, input: string, options = "") =>
  `<p class="setup">${label}: <span id="${id}" data-storyly-input="${input}"${options ? ` data-storyly-options="${options}"` : ""} data-storyly-rebuild="" data-storyly-slot="${id}" data-storyly-label="${label}">${value}</span></p>`;

/** Words that only appear in a popup. */
const textSetting = (id: string, label: string, value: string) =>
  `<p class="setup">${label}: <span id="${id}" data-storyly-rebuild="" data-storyly-slot="${id}" data-storyly-label="${label}">${value}</span></p>`;

/** A sealed letter that opens in a popup. */
const whenLetter = (n: number, title: string, text: string) =>
  `<div class="when reveal d${(n - 1) % 4}">
        <button class="when-card" type="button"><i class="when-flap" aria-hidden="true"></i><i class="when-seal" aria-hidden="true"></i><span data-storyly-slot="when-title-${n}" data-storyly-label="Jab tab ${n}: kab kholna hai">${title}</span></button>
        ${textSetting(`when-${n}`, `Jab tab ${n}: chitthi`, text)}
      </div>`;

/** One apology. Opening it puts one piece of the broken heart back. */
const apology = (n: number, title: string, text: string) =>
  `<div class="reveal d${(n - 1) % 4}">
        <button class="sorry-card glass" type="button"><i aria-hidden="true"></i><span data-storyly-slot="sorry-title-${n}" data-storyly-label="Maafi ${n}: kis baat ke liye">${title}</span></button>
        ${textSetting(`sorry-${n}`, `Maafi ${n}: message ( - likhein to hat jaayegi)`, text)}
      </div>`;

// The heart is cut along five cracks that meet in the middle. Each piece lies between two cracks and starts
// a little way out (x, y, degrees).
const HEART_OUTLINE = "M16 28C4 20 1 13 1 8.5A7.5 7.5 0 0 1 16 6.5 7.5 7.5 0 0 1 31 8.5C31 13 28 20 16 28Z";
const CRACKS = [
  "15.5 14 14.5 10 16.6 8 16 -3",
  "15.5 14 20.5 12 25 13.6 35 10",
  "15.5 14 18.5 18 20.6 20 28 33",
  "15.5 14 13 18.5 10.6 20 4 33",
  "15.5 14 11 12.5 6.5 14.4 -3 11",
];
const PIECES: [outline: string, x: number, y: number, turn: number][] = [
  ["15.5 14 14.5 10 16.6 8 16 -3 35 -3 35 10 25 13.6 20.5 12", 1.5, -1.5, 5],
  ["15.5 14 20.5 12 25 13.6 35 10 35 33 28 33 20.6 20 18.5 18", 2, 0.7, 7],
  ["15.5 14 18.5 18 20.6 20 28 33 4 33 10.6 20 13 18.5", 0.2, 2.2, -6],
  ["15.5 14 13 18.5 10.6 20 4 33 -3 33 -3 11 6.5 14.4 11 12.5", -2, 0.7, -8],
  ["15.5 14 11 12.5 6.5 14.4 -3 11 -3 -3 16 -3 16.6 8 14.5 10", -1.5, -1.5, -5],
];
const BROKEN_HEART = `<svg class="mend" viewBox="-5 -4 42 38" aria-hidden="true">
        <defs>
          <linearGradient id="mend-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfa3b8"/><stop offset=".5" stop-color="#c0638a"/><stop offset="1" stop-color="#94416a"/></linearGradient>
          <linearGradient id="mend-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="32" y2="30"><stop offset="0" stop-color="#fff1c4"/><stop offset=".5" stop-color="#f7c873"/><stop offset="1" stop-color="#c58a2c"/></linearGradient>
          <clipPath id="mend-heart"><path d="${HEART_OUTLINE}"/></clipPath>
          ${PIECES.map(([outline], i) => `<clipPath id="mend-piece-${i}"><polygon points="${outline}"/></clipPath>`).join("")}
        </defs>
        ${PIECES.map(([, x, y, turn], i) => `<g class="piece" style="--x:${x}px;--y:${y}px;--r:${turn}deg"><g clip-path="url(#mend-piece-${i})"><path d="${HEART_OUTLINE}" fill="url(#mend-fill)"/></g></g>`).join("\n        ")}
        <g clip-path="url(#mend-heart)">${CRACKS.map((points, i) => `<polyline class="seam" style="--i:${i}" pathLength="1" points="${points}"/>`).join("")}</g>
      </svg>`;

const CHOCOLATE_NOTES = [
  "Aapka dil bahut khoobsurat hai.",
  "Aap meri zindagi ki sabse meethi baat hain.",
  "Aapki hansi sunkar mera din ban jaata hai.",
  "Aap sone se bhi zyada anmol hain.",
  "Aapka saaf dil mujhe har din achha insaan banna sikhata hai.",
  "Aapke saath bitaya har pal mujhe bahut pyaara hai.",
  "Jab bhi hug ka mann ho, bas keh dijiyega.",
  "Aap jaisi hain, bilkul waisi hi bahut pyaari hain.",
];
const BALLOON_HUES = [0, -130, -75, 45, 170, -30];
const BALLOON_NOTES = [
  "Aapka har din hansi se bhara rahe.",
  "Aapke saare sapne poore hon.",
  "Aapko hamesha sukoon mile.",
  "Aapki sehat hamesha achhi rahe.",
  "Aapko aapke hisse ki har khushi mile.",
  "Aapki smile hamesha aise hi chamakti rahe.",
];

/** The font's name is also what the page already loads, so it is only fetched when changed. */
const fontSetting = (id: string, label: string, font: string) =>
  setting(id, label, font, "font").replace("<span ", `<span data-loaded="${font}" `);

// ---------- Scratch card shapes, as outlines in a 1 × 1 box ----------

const round2 = (n: number) => Math.round(n * 1000) / 1000;

/** A polygon with softened corners. */
function softPolygon(points: [number, number][], soft: number) {
  const toward = (a: [number, number], b: [number, number]) =>
    [round2(a[0] + (b[0] - a[0]) * soft), round2(a[1] + (b[1] - a[1]) * soft)].join(" ");
  const corners = points.map((p, i) => {
    const before = points[(i + points.length - 1) % points.length];
    const after = points[(i + 1) % points.length];
    return `${toward(p, before)}Q${round2(p[0])} ${round2(p[1])} ${toward(p, after)}`;
  });
  return `M${corners.join("L")}Z`;
}

const around = (count: number, radius: (i: number) => number): [number, number][] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    return [0.5 + Math.cos(angle) * radius(i), 0.5 + Math.sin(angle) * radius(i)];
  });

const SHAPES: [id: string, label: string, outline: string][] = [
  [
    "heart",
    "Dil",
    "M.5 .97C.1 .67 0 .45 0 .28C0 .1 .13 0 .27 0C.38 0 .46 .06 .5 .16C.54 .06 .62 0 .73 0C.87 0 1 .1 1 .28C1 .45 .9 .67 .5 .97Z",
  ],
  [
    "teddy",
    "Teddy",
    "M.2 .03A.19 .19 0 1 1 .199 .03ZM.8 .03A.19 .19 0 1 1 .799 .03ZM.5 .1C.81 .1 1 .31 1 .56C1 .82 .79 1 .5 1C.21 1 0 .82 0 .56C0 .31 .19 .1 .5 .1Z",
  ],
  [
    "cloud",
    "Baadal",
    "M.2 .93C.07 .93 0 .83 0 .72C0 .6 .07 .52 .17 .5C.15 .34 .25 .22 .38 .22C.44 .1 .56 .05 .67 .1C.77 .14 .83 .24 .82 .35C.93 .37 1 .47 1 .62C1 .8 .92 .93 .78 .93Z",
  ],
  ["circle", "Gol", "M.5 0A.5 .5 0 0 1 .5 1A.5 .5 0 0 1 .5 0Z"],
  [
    "star",
    "Taara",
    softPolygon(
      around(10, (i) => (i % 2 ? 0.33 : 0.5)),
      0.3,
    ),
  ],
  [
    "flower",
    "Phool",
    softPolygon(
      around(16, (i) => (i % 2 ? 0.39 : 0.5)),
      0.5,
    ),
  ],
  [
    "diamond",
    "Diamond",
    softPolygon(
      around(4, () => 0.5),
      0.1,
    ),
  ],
  [
    "hexagon",
    "Hexagon",
    softPolygon(
      around(6, () => 0.5),
      0.14,
    ),
  ],
];
const SHAPE_OPTIONS = ["card=Card", ...SHAPES.map(([id, label]) => `${id}=${label}`)].join("|");
const SHAPE_DEFS = SHAPES.map(
  ([id, , outline]) => `<clipPath id="shape-${id}" clipPathUnits="objectBoundingBox"><path d="${outline}"/></clipPath>`,
).join("");
const SHAPE_CSS = SHAPES.map(([id]) => `.scratch[data-shape="${id}"]{clip-path:url(#shape-${id})}`).join("\n  ");

/** A 4:5 frame with a scalloped edge: half circles all the way round. */
const SCALLOP = (() => {
  const across = 8, down = 10, x = 0.045, y = 0.036, w = (1 - 2 * x) / across, h = (1 - 2 * y) / down;
  const arc = (dx: number, dy: number) => `a${round2(w / 2 + 0.001)} ${round2(h / 2 + 0.001)} 0 0 1 ${dx} ${dy}`;
  return `M${x} ${y}${arc(w, 0).repeat(across)}${arc(0, h).repeat(down)}${arc(-w, 0).repeat(across)}${arc(0, -h).repeat(down)}Z`;
})();

const scratchCard = (n: number, shape: string, prize: string) =>
  `<div class="scratch-wrap reveal d${n - 1}">
        ${art(["peek", "peek-bunny", "peek-cat"][(n - 1) % 3], "holder")}<p class="ticket-no"><span>Tohfa ${n}</span></p>
        <div class="scratch-stage">
          <div class="scratch" data-shape="${shape}">
            <div class="prize"><p data-storyly-rebuild="" data-storyly-slot="gift-prize-${n}" data-storyly-label="Card ${n}: gift ( - likhein to card hat jaayega)">${prize}</p></div>
            <canvas></canvas>
          </div>
        </div>
        <div class="scratch-hearts" aria-hidden="true">${art("heart").repeat(3)}</div>
        <p class="scratch-note" role="status">Ungli se chamkeeli parat hataiye</p>
        ${setting(`gift-shape-${n}`, `Card ${n}: shape`, shape, "choice", SHAPE_OPTIONS).replace("<span ", '<span data-shape-choice="" ')}
      </div>`;

const dotsPhoto = (n: number, src: string) =>
  `<img src="${src}" alt="" crossorigin="anonymous" data-storyly-slot="dots-photo-${n}" data-storyly-label="Dots: photo ${n}">`;

export const BIRTHDAY_MAALKIN = String.raw`<!doctype html>
<html lang="hi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#d9cfe0">
<title>Happy Birthday, Maalkin</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<!-- Fonts load in the background: with a normal link, a slow connection would leave the page blank until they arrive -->
<script>
  document.documentElement.classList.add("js");
  window.addFont = function (href) {
    return new Promise(function (done) {
      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.onload = link.onerror = done;
      document.head.appendChild(link);
    });
  };
  window.fontsAdded = [addFont("https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Kalam:wght@400;700&family=Pacifico&family=Quicksand:wght@500;600;700&display=swap")];
</script>
<style>
  :root{
    --bg:#ead6db; --rose:#c25f88; --pink:#cf8aa5; --blush:#97365f; --gold:#86294f; --gold2:#8c2c56;
    --ink:#432335; --soft:#4d2d41; --muted:#593a4e; --glass:rgba(252,246,242,.8); --line:rgba(190,125,150,.5);
    --display:"Baloo 2", system-ui, sans-serif; --script:"Pacifico", cursive; --hand:"Kalam", cursive;
    --body:"Quicksand", system-ui, sans-serif;
  }
  *{box-sizing:border-box}
  /* overflow on <html> keeps the body's own "clip" on the body, so nothing can widen the page */
  html{scroll-behavior:smooth;-webkit-text-size-adjust:100%;overflow-x:hidden}
  html.locked{overflow:hidden}
  body{margin:0;font-family:var(--body);font-weight:500;font-synthesis-weight:none;background:var(--bg);color:var(--ink);line-height:1.6;overflow-x:clip;-webkit-font-smoothing:antialiased}
  img,video{display:block;max-width:100%}
  button{font:inherit;cursor:pointer}
  ::selection{background:var(--rose);color:#fcf6f2}

  #fx{position:fixed;inset:0;width:100%;height:100%;z-index:90;pointer-events:none}

  /* Optional full-screen photo or video behind each section; they dissolve into each other on scroll */
  .bg{position:absolute;inset:0;overflow:hidden}
  .bg :is(img,video){width:100%;height:100%;object-fit:cover}
  html:not(.js) .bg img[src^="data:"]{opacity:.55}
  html:not(.js) :is(section,.hero)>*:not(.bg,.scene,.age-ghost){position:relative;z-index:1}
  html:not(.js) .hero{padding-top:72px}
  .js .bg{position:fixed;z-index:-1;opacity:0;visibility:hidden;transition:opacity 1.1s ease,visibility 1.1s}
  .js :is(.bg,.cover) img[src^="data:"]{display:none}
  .js .on>.bg:is(.is-live,:has(video,img:not([src^="data:"]))){opacity:1;visibility:visible}
  .js .on>.bg img{animation:slow-zoom 16s ease-out both}
  @keyframes slow-zoom{from{scale:1.12}}
  /* Keeps the words readable on any photo */
  .bg:is(.is-live,:has(video,img:not([src^="data:"])))::after{content:"";position:absolute;z-index:1;inset:0;background:linear-gradient(rgba(240,226,231,.86),rgba(240,226,231,.8) 45%,rgba(240,226,231,.88))}
  .bg.is-live::after{opacity:.5}
  .setup{max-width:560px;margin:14px auto;padding:10px 14px;border:1px dashed var(--line);border-radius:12px;color:var(--muted);font-size:14px;text-align:center}
  .js .setup{display:none}

  /* Shared section bits */
  section{position:relative;padding:118px 20px 128px}
  .wrap{max-width:1080px;margin:0 auto}
  .head{text-align:center;max-width:680px;margin:0 auto 44px}
  .kicker{display:inline-block;padding:3px 18px;border:2px dashed #e69ab7;border-radius:99px;font-family:var(--hand);font-weight:700;font-size:18px;color:var(--gold);background:rgba(252,246,242,.85)}
  /* The name's font needs weight to be read easily over photos */
  .name,.gate-title,.finale .big{font-weight:700}
  h2{font-family:var(--display);font-weight:700;font-size:clamp(36px,9vw,62px);line-height:1.08;margin:14px 0 12px;color:var(--gold2);text-wrap:balance}
  .sub{color:var(--soft);font-weight:700;font-size:16.5px;margin:0;text-shadow:none}
  .glass{background:rgba(252,246,242,.9);border:2px solid #edb9cd;box-shadow:0 8px 0 rgba(255,157,194,.35)}
  .btn{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:14px 30px;border:0;border-radius:999px;font-weight:700;font-size:16.5px;color:#fcf6f2;text-shadow:0 1px 2px rgba(130,10,66,.55);
    background:linear-gradient(#bb5580,#a5406b);box-shadow:0 5px 0 #7f2d51,0 12px 20px rgba(120,50,85,.2),inset 0 1px 0 rgba(252,246,242,.35);transition:transform .2s ease}
  .btn:hover{transform:translateY(-2px)}
  .btn:active{transform:translateY(4px);box-shadow:0 1px 0 #7f2d51}
  

  /* Scroll reveal (only when the script runs) */
  .js .reveal{opacity:0;transform:translateY(34px);transition:opacity .9s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1)}
  .js .reveal.in{opacity:1;transform:none}
  .js .reveal.d1{transition-delay:.1s}.js .reveal.d2{transition-delay:.2s}.js .reveal.d3{transition-delay:.3s}

  /* ---------- Gift intro ---------- */
  .gate{display:none}
  .js .gate{position:fixed;inset:0;z-index:88;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;overflow:hidden;
    padding:20px 24px calc(112px + env(safe-area-inset-bottom));text-align:center;background:var(--bg);transition:opacity 1.2s ease,visibility 1.2s}
  .gate>*{position:relative}
  .gate .cover{position:absolute;inset:0;transition:transform 1.4s cubic-bezier(.5,0,.2,1)}
  .gate .cover :is(img,video){width:100%;height:100%;object-fit:cover}
  .gate .cover:has(video,img:not([src^="data:"]))::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(255,240,247,.2) 35%,rgba(255,240,247,.94) 78%)}
  .js .gate.open{opacity:0;visibility:hidden}
  .gate.open .cover{transform:scale(1.35)}
  /* The gift box. Its parts lie exactly over each other; the teddy comes up between them */
  .gate .scene{position:absolute;z-index:0}
  .gift-stage{--g:min(66vw,36svh,350px);z-index:1;width:var(--g);aspect-ratio:652/761;margin-bottom:4px;animation:bob-art 3.4s ease-in-out infinite}
  .gift-stage :is(img,div,i){position:absolute;will-change:transform}
  .gift-stage>.art{inset:0;width:100%;height:100%}
  .gift-glow{inset:-34%;border-radius:50%;opacity:0;background:radial-gradient(closest-side,rgba(255,240,205,.85),rgba(255,226,200,.35) 55%,transparent)}
  .gift-teddy{left:50%;bottom:4%;width:74%;margin-left:-37%;opacity:0}
  .gift-pose{position:relative!important;transform-origin:50% 90%}
  .gift-still{position:relative!important;width:100%;height:auto}
  .gift-wave{right:0.0%;bottom:0;width:112.6%;max-width:none;height:auto;opacity:0}
  .gift-name{position:absolute;left:30%;right:30%;top:66.4%;text-align:center;font-family:var(--script);font-size:calc(var(--g)*.062);line-height:1.5;white-space:nowrap;color:#fcf6f2;opacity:0}
  .gift-sweets{left:50%;top:52%}
  .gift-sweets img{left:-37px;top:-37px;width:74px;height:74px;object-fit:contain;opacity:0}
  .gift-heart{z-index:3;width:80px;height:75px;margin:-37px 0 0 -40px;opacity:0}
  .js .gate.filming{justify-content:center}
  .filming .gift-stage{animation:none;transition:translate .9s cubic-bezier(.4,0,.2,1)}
  .gate-title,.gate-text,.gate-btn,.gate-hint{transition:opacity .4s}
  .filming :is(.gate-title,.gate-text,.gate-btn,.gate-hint){opacity:0;pointer-events:none}
  .gate .gate-skip{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:2;min-height:44px;padding:0 14px;border:0;border-radius:99px;background:rgba(252,246,242,.75);color:var(--ink);font:inherit;font-size:13px;cursor:pointer;animation:skip-in 1s 1.2s both}
  @keyframes skip-in{from{opacity:0}to{opacity:1}}
  .gate-title{font-family:var(--script);font-size:clamp(38px,10.5vw,72px);line-height:1.35;margin:0;color:var(--gold2)}
  .gate-text{font-weight:700;color:var(--soft);margin:0;max-width:340px}
  .gate-hint{font-size:13px;color:var(--muted);margin:0}

  /* ---------- Hero ---------- */
  .hero{position:relative;isolation:isolate;min-height:max(100svh,700px);display:flex;flex-direction:column;justify-content:center;text-align:center;padding:64px 24px 190px;overflow:hidden}
  .hero-copy{position:relative;z-index:2;width:100%;max-width:820px;margin:0 auto}
  .hero-bear{position:relative;z-index:1;width:auto;height:min(27svh,60vw,290px);margin:0 auto 12px}
  .with-portrait .hero-bear{display:none}
  .badge{display:inline-block;padding:5px 18px;border:2px solid #fcf6f2;border-radius:99px;font-size:14px;font-weight:700;color:#5a3a00;background:linear-gradient(#e8dca3,#e4c679);box-shadow:0 4px 0 #d2a95b}
  .eyebrow{margin:14px 0 0;color:var(--soft);font-weight:700;font-size:15px}
  .hb{font-family:var(--display);font-weight:800;font-size:clamp(48px,13.6vw,116px);line-height:1;margin:8px 0 0;color:#fcf6f2;-webkit-text-stroke:9px #cf6791;paint-order:stroke fill;filter:drop-shadow(0 6px 0 #9f3d64)}
  html:not(.js) [data-storyly-recipient]{overflow-wrap:anywhere}
  .name,.gate-title,.finale .big{width:100%}
  .name{font-family:var(--script);font-size:clamp(58px,17vw,140px);line-height:1.4;margin:0;color:var(--gold2)}
  .tagline{font-family:var(--hand);font-weight:700;font-size:clamp(19px,3.4vw,27px);line-height:1.4;color:var(--ink);margin:0;text-wrap:balance}
  .hero-text{max-width:560px;color:var(--soft);font-weight:700;margin:14px auto 0;font-size:16.5px;text-wrap:pretty}
  .portrait{position:relative;z-index:1;width:min(66vw,37svh,340px);margin:0 auto 26px;padding:17px;filter:drop-shadow(0 18px 20px rgba(120,70,95,.3))}
  .portrait::before{content:"";position:absolute;inset:0;background:linear-gradient(160deg,#fcf6f2,#f4d2df);clip-path:url(#scallop)}
  .portrait>:is(img:not(.art),video){position:relative;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:20px;background:#f4d2df}
  .portrait .expand{top:30px;right:30px}
  .portrait>.art{position:absolute;z-index:2;height:auto}
  .portrait-bow{left:50%;top:-34px;width:104px;margin-left:-52px}
  .portrait-bear{right:-36px;bottom:-22px;width:104px}
  .portrait-berry{left:-24px;bottom:-12px;width:58px;rotate:-14deg}
  /* Her age, like a shiny foil balloon */
  .age-ghost{position:absolute;z-index:3;top:44px;right:max(16px,calc(50% - 310px));font-family:var(--display);font-weight:800;font-size:min(21vw,118px);line-height:.8;color:transparent;rotate:9deg;pointer-events:none;user-select:none;
    background:linear-gradient(125deg,#eca0bd 8%,#d36a94 36%,#edb6cd 47%,#c55785 60%,#e085a9);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 2px 0 #fcf6f2) drop-shadow(0 8px 8px rgba(120,70,95,.4));animation:floaty 4s ease-in-out infinite}
  html:not(.js) .age-ghost{display:none}
  @keyframes floaty{0%,100%{translate:0 0}50%{translate:0 -12px}}
  .scroll-cue{margin:22px 0 0;font-weight:600;font-size:15px;color:var(--soft);animation:floaty 2.2s ease-in-out infinite}

  /* ---------- Marquee ---------- */
  .marquee{--lace:radial-gradient(circle at 50% 50%,#f6ebe6 5px,#e3bfca 5.5px 6.500px,transparent 7px);position:relative;z-index:2;overflow:hidden;padding:24px 0;
    background:var(--lace) 0 -8px/18px 18px repeat-x,var(--lace) 0 calc(100% + 8px)/18px 18px repeat-x,linear-gradient(90deg,rgba(252,246,242,.16),transparent 22%,rgba(252,246,242,.2) 50%,transparent 78%,rgba(252,246,242,.16)),linear-gradient(#cf8ba5,#bd7291)}
  /* A bar of chocolate */
  .marquee.alt{background:linear-gradient(135deg,rgba(255,225,200,.16) 8px,transparent 9px) 0 0/74px 100%,linear-gradient(90deg,#3f2116 4px,rgba(255,220,195,.14) 4px 7px,transparent 7px 68px,rgba(40,16,8,.5) 68px) 0 0/74px 100%,linear-gradient(#7d4d38,#5b3223)}
  .track{display:flex;width:max-content;animation:mq 26s linear infinite}
  .marquee.alt .track{animation-direction:reverse}
  .track>span{display:flex;flex:none;align-items:center;gap:14px;padding-right:14px;font-family:var(--display);font-weight:700;font-size:clamp(17px,2.4vw,22px);color:var(--gold2);white-space:nowrap}
  html:not(.js) .track>span{color:#fcf6f2}
  .chip{padding:6px 18px;border:2px solid #d9a9b9;border-radius:99px;background:#faf1ec}
  .alt .chip{color:#5b3223;border-color:#c9a488;background:#f6e9da}
  .track .art{flex:none;width:54px;height:54px;margin:-8px 0;object-fit:contain}
  @keyframes mq{to{transform:translateX(-50%)}}

  /* ---------- Time alive counter ---------- */
  .born{display:inline-block;margin-top:10px;padding:6px 14px;border-radius:999px;background:#fcf6f2;color:var(--blush);font-weight:500;font-size:14px}
  .stats{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;max-width:860px;margin:0 auto}
  .stat{border-radius:28px;padding:16px 10px 20px;text-align:center;position:relative;overflow:hidden}
  .stat .art{width:74px;height:74px;margin:0 auto 6px;object-fit:contain}
  .stat b{display:block;font-family:var(--display);font-size:clamp(22px,5.4vw,40px);font-weight:800;line-height:1.1;color:var(--gold2);font-variant-numeric:tabular-nums}
  .stat span{font-weight:600;font-size:14px;color:var(--muted);letter-spacing:.05em}
  .stats-note{text-align:center;font-family:var(--hand);font-weight:700;font-size:20px;color:var(--ink);margin:28px auto 0;max-width:560px}

  /* ---------- Birthday Wrapped ---------- */
  .wrapped-row{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:10px 20px 28px;margin:0 -20px;scrollbar-width:none}
  .wrapped-row::-webkit-scrollbar{display:none}
  .wcard{flex:0 0 min(78vw,300px);scroll-snap-align:center;aspect-ratio:3/4.3;border:5px solid #fcf6f2;border-radius:36px;padding:26px 24px;display:flex;flex-direction:column;position:relative;overflow:hidden;color:var(--ink);
    box-shadow:0 24px 60px rgba(120,70,95,.16);transition:transform .3s ease}
  .wcard:hover{transform:translateY(-6px) rotate(-1deg)}
  .wcard>.art{position:absolute;right:12px;top:12px;width:122px;height:122px;object-fit:contain;rotate:5deg}
  .wcard h3{max-width:60%}
  .story-card>.art{width:min(58vw,270px);height:min(58vw,270px);object-fit:contain}
  .wcard::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,rgba(252,246,242,.2),transparent 32%,transparent 62%,rgba(252,246,242,.1))}
  .wcard small{font-size:14px;font-weight:700}
  .wcard h3{margin:10px 0 0;font-size:18px;font-weight:600}
  .wcard .big{margin:auto 0 0;font-family:var(--display);font-weight:800;font-size:clamp(30px,8vw,40px);line-height:1.08;position:relative;z-index:1}
  .wcard .note{margin:10px 0 0;font-size:14.5px;font-weight:500;font-weight:700;position:relative;z-index:1}
  .wcard:nth-child(1){background:linear-gradient(160deg,#f1c5d5,#e69ab7)}
  .wcard:nth-child(2){background:linear-gradient(160deg,#ede2b5,#e4c679)}
  .wcard:nth-child(3){background:linear-gradient(160deg,#dbcff3,#b5a0e3)}
  .wcard:nth-child(4){background:linear-gradient(160deg,#f1d7c5,#ecbaa2)}
  .wcard:nth-child(5){background:linear-gradient(160deg,#cbe9dc,#9dd2be)}
  .wcard:nth-child(6){background:linear-gradient(160deg,#cde2f2,#a6cbea)}
  .swipe{text-align:center;color:var(--muted);font-size:13px;margin:0}

  /* ---------- Polaroids ---------- */
  .carousel{display:grid;grid-template-columns:repeat(2,1fr);gap:22px 16px;max-width:960px;margin:0 auto}
  .photo-card{position:relative;margin:0;padding:11px 11px 0;border:3px solid #edb9cd;border-radius:26px;background:#fcf6f2;box-shadow:0 26px 60px rgba(120,70,95,.25);cursor:zoom-in}
  .photo-card :is(img:not(.art),video){width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:13px;background:#f4d2df;-webkit-user-drag:none;user-select:none;-webkit-user-select:none}
  .js .carousel{--card:min(66vw,320px);margin-top:26px;position:relative;display:block;max-width:none;height:calc(var(--card)*1.333 + 52px);perspective:1200px;touch-action:pan-y;cursor:grab}
  .js .carousel.held{cursor:grabbing}
  .js .photo-card{position:absolute;top:0;left:50%;width:var(--card);margin-left:calc(var(--card)/-2);backface-visibility:hidden;will-change:transform}
  .js .photo-card:not(.front){cursor:pointer}
  .js .photo-card figcaption{opacity:0;transition:opacity .35s}
  .js .photo-card.front figcaption{opacity:1}
  .photo-card.front{border-color:#eca0ba;box-shadow:0 24px 40px rgba(120,70,95,.3)}
  .photo-card>.art{position:absolute;z-index:2;left:50%;top:-25px;width:78px;height:auto;margin-left:-39px}
  .carousel-bar{display:flex;align-items:center;justify-content:center;gap:16px;margin-top:20px}
  .carousel-bar button{display:grid;place-items:center;width:48px;height:48px;padding:0;border:1px solid rgba(190,115,145,.6);border-radius:50%;color:var(--gold2);background:#fcf6f2}
  .carousel-bar button:hover{background:rgba(190,115,145,.18)}
  .carousel-bar p{min-width:64px;margin:0;text-align:center;color:var(--soft);font-size:15px;font-variant-numeric:tabular-nums}
  .photo-card figcaption{font-family:var(--hand);font-weight:700;color:var(--gold2);text-align:center;font-size:17px;padding:12px 6px 15px;line-height:1.35}

  /* ---------- Flip cards ---------- */
  .reasons{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;max-width:960px;margin:0 auto}
  .flip{min-height:236px}
  .face{border-radius:24px;padding:20px 16px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
  .face.front{background:#fcf6f2;border:3px solid #edb9cd;box-shadow:0 8px 0 rgba(255,157,194,.4)}
  .front .art{width:96px;height:96px;margin-bottom:6px;object-fit:contain}
  .front .num{font-family:var(--display);font-weight:800;font-size:15px;line-height:1;color:var(--muted)}
  .front h3{font-family:var(--display);font-weight:700;color:var(--gold2);font-size:21px;margin:4px 0 0;line-height:1.2}
  .front .tap{font-size:13.5px;color:var(--muted);margin-top:10px}
  .back{border:3px solid #e69ab7;background:linear-gradient(160deg,#f6dde7,#f2cada);color:var(--ink);font-family:var(--hand);font-size:17px;line-height:1.45;margin-top:10px}
  .flip:nth-child(3n+2) .back{background:linear-gradient(160deg,#f4efd5,#e7d79f);border-color:#e4c679}
  .flip:nth-child(3n) .back{background:linear-gradient(160deg,#e3daf6,#cbbdee);border-color:#b5a0e3}
  .js .flip{perspective:1100px;cursor:pointer}
  .js .flip .inner{position:relative;width:100%;height:100%;min-height:236px;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.3,1.3,.5,1)}
  .js .flip.flipped .inner{transform:rotateY(180deg)}
  .js .flip .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;margin:0}
  .js .flip .back{transform:rotateY(180deg)}

  /* ---------- Timeline ---------- */
  .memories{display:grid;gap:26px;max-width:520px;margin:0 auto}
  .memory{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:flex-end;min-height:min(74svh,680px);padding:150px 16px 16px;border:6px solid #fcf6f2;border-radius:38px;overflow:hidden;background:linear-gradient(160deg,#f1c5d5,#dacdf2);box-shadow:0 -8px 30px rgba(120,70,95,.22);transform-origin:50% 0}
  .memory:nth-child(2){background:linear-gradient(160deg,#ebdfb0,#edc7b8)}
  .memory:nth-child(3){background:linear-gradient(160deg,#c1e0ef,#cbe9dc)}
  .memory>:is(img:not(.art),video){position:absolute;inset:0;z-index:-2;width:100%;height:100%;object-fit:cover}
  .memory>div{padding:16px 20px 20px;border-radius:26px;background:rgba(252,246,242,.93)}
  .memory>.art{position:absolute;right:16px;top:14px;width:92px;height:100px;object-fit:contain}
  .memory-no{position:absolute;left:18px;top:18px;display:grid;place-items:center;width:56px;height:56px;border:3px solid #fcf6f2;border-radius:50%;font-family:var(--display);font-weight:800;font-size:24px;line-height:1;color:#fcf6f2;background:#be5581}
  .memory .when{display:inline-block;font-family:var(--hand);font-weight:700;font-size:17px;color:var(--gold)}
  /* Each card stops near the top and the next one slides over it. "back" (0 to 1) is how far it is covered */
  .js .memory{position:sticky;top:calc(11svh + var(--n,0)*10px);scale:calc(1 - var(--back,0)*.08)}
  .js .memory.tall{position:relative;top:auto;scale:none;filter:none}
  .memory h3{font-family:var(--display);font-weight:700;font-size:clamp(28px,7.4vw,38px);line-height:1.15;margin:2px 0 6px;color:var(--gold2);text-wrap:balance}
  .memory p{margin:0;max-width:46ch;color:var(--soft);font-size:16.5px}

  /* ---------- Video ---------- */
  .video-frame{position:relative;width:fit-content;max-width:min(860px,100%);margin:0 auto;border:12px solid #e69ab7;border-radius:40px;overflow:hidden;background:#fcf6f2;
    box-shadow:0 10px 0 #cd7b9d,0 30px 70px rgba(120,70,95,.25)}
  .video-frame :is(img,video){max-height:75vh;object-fit:contain}

  /* ---------- Cake ---------- */
  .cake-sec{text-align:center}
  .cake{position:relative;width:min(94vw,520px);aspect-ratio:1;margin:0 auto;touch-action:pan-y}
  .cake>canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
  /* Simple cake: in the editor, while the 3D one loads, and if it can't */
  .cake-flat i{position:absolute;left:50%;translate:-50% 0;display:block}
  .stand{bottom:8%;width:80%;height:6%;border-radius:50%;background:linear-gradient(90deg,#e69ab7,#f6dde7 45%,#e69ab7)}
  .layer{border-radius:12px;background:radial-gradient(circle at 12px 18px,#5b2f1e 11px,transparent 12px) 0 0/24px 34px repeat-x,linear-gradient(#5b2f1e,#5b2f1e) 0 0/100% 18px no-repeat,linear-gradient(90deg,#e39fb8,#f2cada 40%,#e39fb8)}
  .layer.low{bottom:11%;width:64%;height:25%}
  .layer.high{bottom:36%;width:42%;height:22%}
  .candles{position:absolute;left:0;right:0;bottom:57.5%;display:flex;justify-content:center;align-items:flex-end;gap:12px}
  .candle{position:relative;width:15px;height:62px;padding:0;border:0;border-radius:7px/3px;background:repeating-linear-gradient(-35deg,#fcf6f2 0 8px,#e991b1 8px 13px)}
  .candle::after{content:"";position:absolute;inset:-34px -8px -4px}
  .candle::before{content:"";position:absolute;left:50%;bottom:calc(100% - 2px);width:2px;height:8px;margin-left:-1px;background:#2b1a12}
  /* In 3D the candles are drawn; the buttons sit invisibly over their flames */
  .cake>canvas{opacity:0}
  .is-3d>canvas{opacity:1;transition:opacity .7s}
  .is-3d .cake-flat{opacity:0;visibility:hidden;transition:opacity .7s .1s,visibility 0s .8s}
  .is-3d .candles{inset:0;display:block;pointer-events:none}
  .is-3d .candle{position:absolute;width:44px;height:56px;margin:-34px 0 0 -22px;background:none;border-radius:22px;pointer-events:auto}
  .is-3d .candle::before,.is-3d .candle::after,.is-3d .candle>span{display:none}
  .flame{position:absolute;left:50%;bottom:calc(100% + 2px);width:13px;height:30px;margin-left:-6.5px;border-radius:50% 50% 50% 50%/72% 72% 28% 28%;
    background:radial-gradient(60% 34% at 50% 92%,rgba(70,120,255,.75),transparent 75%),radial-gradient(55% 60% at 50% 70%,#f6f3dd 25%,#ebd79e 60%,#db9b52 90%);
    filter:blur(.7px);box-shadow:0 0 34px 14px rgba(255,170,70,.45);transform-origin:50% 100%;animation:flick 1.1s ease-in-out infinite;transition:opacity .25s,scale .25s}
  .candle:nth-child(2) .flame{animation-delay:-.4s}.candle:nth-child(3) .flame{animation-delay:-.75s}
  @keyframes flick{0%,100%{transform:rotate(-1.5deg) scaleY(1)}25%{transform:rotate(1deg) scaleY(1.07)}50%{transform:rotate(2deg) scaleY(.94)}75%{transform:rotate(-.5deg) scaleY(1.04)}}
  .candle.out .flame{opacity:0;scale:.2}
  .smoke{position:absolute;left:50%;bottom:calc(100% + 8px);width:10px;height:10px;margin-left:-5px;border-radius:50%;background:rgba(225,220,228,.5);filter:blur(4px);opacity:0}
  .candle.out .smoke{animation:smoke 2.6s ease-out forwards}
  @keyframes smoke{0%{opacity:.9;transform:none}50%{transform:translate(9px,-70px) scale(2.4)}100%{opacity:0;transform:translate(-7px,-150px) scale(5)}}
  .wish{max-width:520px;margin:24px auto 0;font-family:var(--hand);font-size:22px;color:var(--gold2)}
  .js .cake-sec:not(.done) .wish{opacity:0;transform:translateY(10px)}
  .js .wish{transition:opacity .6s,transform .6s}
  .btn.quiet{background:#fcf6f2;color:var(--gold2);border:2px solid #e69ab7;text-shadow:none;box-shadow:0 6px 0 #edb9cd}
  .btn.quiet:active{box-shadow:0 1px 0 #edb9cd}
  .mic-note{max-width:420px;min-height:3.2em;margin:16px auto 0;font-size:15px;color:var(--soft)}
  .listening .mic-note{font-family:var(--hand);font-size:21px;line-height:1.35;color:var(--gold2)}
  .done .mic,.done .mic-note{display:none}
  /* Flames bend away while she blows */
  .puffed .flame{animation:bend .45s ease-out}
  @keyframes bend{0%,100%{transform:none}35%{transform:rotate(48deg) scaleY(.65)}}
  .cake-actions{margin-top:26px;display:flex;justify-content:center;gap:12px;flex-wrap:wrap}
  .no-js-hide{display:none}
  .js .no-js-hide{display:inline-flex}

  /* ---------- Scratch card ---------- */
  .defs{position:absolute;width:0;height:0}
  .scratch-row{display:grid;grid-template-columns:minmax(0,350px);justify-content:center;gap:150px 34px;max-width:1120px;margin:0 auto;padding-top:126px}
  .scratch-wrap{--card:#f0d3dc;--edge:#cf93a8;position:relative;padding:44px 24px 26px;border:4px solid #faf1ec;border-radius:46px;text-align:center;background:radial-gradient(circle,rgba(252,246,242,.5) 4px,transparent 5px) 0 0/30px 30px,var(--card);box-shadow:0 8px 0 var(--edge),0 22px 34px rgba(120,70,95,.2)}
  .scratch-wrap:nth-child(2){--card:#d9d0ea;--edge:#a598c9}
  .scratch-wrap:nth-child(3){--card:#f1e2bf;--edge:#cfb277}
  /* Its paws rest on the card's top edge */
  .scratch-wrap>.holder{position:absolute;z-index:2;left:50%;bottom:100%;width:auto;height:150px;translate:-50% 32px;transform-origin:50% 100%}
  .won>.holder{animation:cheer 1.1s cubic-bezier(.3,1.5,.5,1)}
  @keyframes cheer{0%,100%{transform:none}25%{transform:translateY(-16px) rotate(-5deg)}55%{transform:translateY(-9px) rotate(5deg)}}
  .scratch-hearts{display:flex;justify-content:center;gap:10px;margin:0 0 8px}
  .scratch-hearts .art{width:30px;opacity:.28;filter:grayscale(1);transition:opacity .4s,scale .5s cubic-bezier(.3,1.8,.5,1)}
  .scratch-hearts .full{opacity:1;filter:none;scale:1.12}
  .paw{position:fixed;z-index:91;left:0;top:0;width:78px;margin:-12px 0 0 -38px;pointer-events:none;opacity:0;transition:opacity .25s}
  .paw.show{opacity:1}
  .ticket-no{display:flex;align-items:center;gap:14px;margin:0;font-family:var(--display);font-weight:700;font-size:21px;color:var(--gold2)}
  .ticket-no::before,.ticket-no::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--gold))}
  .ticket-no::after{rotate:180deg}
  .scratch-stage{width:min(100%,256px);margin:16px auto 16px;filter:drop-shadow(0 8px 8px rgba(120,70,95,.22))}
  .scratch-note{min-height:26px;margin:0;color:var(--soft);font-size:15px}
  .won{border-color:var(--gold2)}
  .won .scratch-note{font-family:var(--hand);font-weight:700;font-size:18px;line-height:1.4;color:var(--gold2)}
  .won .scratch-stage{animation:won 1s cubic-bezier(.3,1.6,.5,1) both}
  @keyframes won{0%{scale:1}35%{scale:1.09;rotate:-2deg}100%{scale:1;rotate:0deg}}
  .scratch canvas:focus-visible{outline:3px solid var(--gold2);outline-offset:-6px}
  .scratch{position:relative;aspect-ratio:1;border-radius:22px;overflow:hidden;background:linear-gradient(140deg,#f4efd5,#f3d0e0)}
  .scratch[data-shape="card"]{aspect-ratio:16/10}
  ${SHAPE_CSS}
  .prize{background:radial-gradient(circle,rgba(217,160,181,.28) 3px,transparent 4px) 0 0/22px 22px;position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:22px;text-align:center}
  .prize .pe{font-size:42px}
  .prize p{max-width:62%;margin:0;font-family:var(--display);font-weight:700;font-size:20px;line-height:1.2;color:#90335b}
  [data-shape="card"] .prize p{max-width:100%}
  [data-shape="heart"] .prize{padding-bottom:26%}
  [data-shape="cloud"] .prize{padding-top:30%}
  .scratch canvas{display:none;position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;transition:opacity .7s}
  .js .scratch canvas{display:block}
  .scratch.revealed canvas{opacity:0;pointer-events:none}

  /* ---------- Coupons ---------- */
  .coupons{display:grid;gap:16px;max-width:860px;margin:0 auto}
  .ticket{position:relative;display:grid;grid-template-columns:1fr 104px;min-height:130px;border-radius:20px;overflow:hidden;
    background:linear-gradient(110deg,#fcf6f2,#f2cddc);color:var(--ink);
    -webkit-mask:radial-gradient(circle 13px at calc(100% - 104px) 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(circle 13px at calc(100% - 104px) 100%,#0000 98%,#000) bottom/100% 51% no-repeat;
    mask:radial-gradient(circle 13px at calc(100% - 104px) 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(circle 13px at calc(100% - 104px) 100%,#0000 98%,#000) bottom/100% 51% no-repeat}
  .ticket:nth-child(2){background:linear-gradient(110deg,#fcf6f2,#cfe2f3)}
  .ticket:nth-child(3){background:linear-gradient(110deg,#fcf6f2,#cbe9dc)}
  .ticket:nth-child(4){background:linear-gradient(110deg,#fcf6f2,#dbcff3)}
  .t-stub .art{width:62px;height:62px;object-fit:contain}
  .ticket .t-main{padding:20px 20px 20px 22px}
  .ticket small{font-size:13px;font-weight:600;color:#993e63}
  .ticket h3{font-family:var(--display);font-size:22px;margin:4px 0 4px;line-height:1.15}
  .ticket p{margin:0;font-weight:600;font-size:14.5px}
  .t-stub{border-left:3px dashed #e69ab7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:10px}
  .t-stub .te{font-size:32px}
  .redeem{border:0;border-radius:999px;min-height:44px;padding:8px 13px;font-size:13px;font-weight:700;background:#b34772;color:#fcf6f2}
  .stamp{position:absolute;right:120px;top:50%;translate:0 -50%;rotate:-14deg;padding:6px 14px;border:3px solid #ad2458;border-radius:10px;color:#ad2458;
    font-weight:800;letter-spacing:.12em;font-size:18px;text-transform:uppercase;opacity:0;scale:2;transition:opacity .3s,scale .35s cubic-bezier(.3,1.6,.5,1);pointer-events:none}
  .ticket.redeemed .stamp{opacity:.9;scale:1}

  /* ---------- Apology ---------- */
  #fx{transition:opacity .7s}
  .serious #fx{opacity:0}
  .sorry-bear{width:min(170px,42vw);margin:30px auto 0}
  .mend{display:block;width:min(300px,74vw);margin:0 auto;overflow:visible;filter:drop-shadow(0 18px 30px rgba(120,70,95,.23));transition:filter 1.4s}
  .piece{transform-origin:16px 14px;transition:transform 1.4s cubic-bezier(.3,.9,.3,1),opacity 1.4s}
  .js .piece:not(.home){transform:translate(var(--x),var(--y)) rotate(var(--r))}
  .seam{fill:none;stroke:url(#mend-gold);stroke-width:.62;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:0}
  .js .seam{stroke-dashoffset:1;opacity:0}
  .js .mended .seam{stroke-dashoffset:0;opacity:1;transition:stroke-dashoffset 1.6s ease,opacity .2s;transition-delay:calc(1.2s + var(--i)*.28s)}
  .mended .mend{filter:drop-shadow(0 0 30px rgba(190,115,145,.4));transition-delay:2.6s}
  .sorry-done{max-width:560px;margin:22px auto 0;text-align:center;font-family:var(--hand);font-size:clamp(19px,4.6vw,23px);line-height:1.5;color:var(--gold);font-weight:700;text-wrap:balance}
  .js .sorry-done{visibility:hidden;opacity:0}
  .js .mended .sorry-done{visibility:visible;opacity:1;transition:opacity 1.2s 2.8s}
  .sorry-hint{text-align:center;color:var(--ink);font-weight:600;font-size:14.5px;margin:26px 0 16px}
  .sorry-row{display:grid;gap:12px;max-width:560px;margin:0 auto}
  .sorry-card{display:flex;align-items:center;gap:14px;width:100%;min-height:64px;padding:14px 18px;border-radius:24px;text-align:left;color:var(--ink);font-family:var(--hand);font-size:clamp(18px,4.8vw,21px);line-height:1.3;cursor:pointer;transition:border-color .4s,translate .3s}
  .sorry-card:hover{translate:0 -2px}
  .sorry-card i{flex:none;width:12px;height:12px;border:1.5px solid var(--gold);rotate:45deg;transition:background .6s,box-shadow .6s}
  .sorry-card.read{border-color:rgba(190,115,145,.55)}
  .sorry-card.read i{background:var(--gold);box-shadow:0 0 14px rgba(190,115,145,.7)}
  .sorry-end{max-width:560px;margin:26px auto 0;padding:16px 20px;border-radius:24px;text-align:center;color:var(--ink);background:rgba(252,246,242,.82);font-size:16.5px;line-height:1.7}
  @media (prefers-reduced-motion:reduce){.piece,.sorry-card,.js .mended .seam,.js .mended .sorry-done,.mended .mend{transition:none}}

  /* ---------- Live scenes ---------- */
  .live-scene{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.2s}
  .is-live>.live-scene{opacity:1}
  #sorry{touch-action:pan-y}
  .js .glass-hint{display:block;margin:10px 0 0}
  #chaand{--soft:#fdf8f4;--muted:#d9cfe8}
  #chaand .sub{text-shadow:none}
  #chaand h2{color:#f8e9c8;text-shadow:none}
  .moon{position:relative;width:min(82vw,470px);aspect-ratio:1;margin:0 auto;animation:bob-art 7s ease-in-out infinite}
  .moon.reveal.in{transition:opacity .9s}
  .moon::before{content:"";position:absolute;inset:-6%;border-radius:50%;background:radial-gradient(closest-side,rgba(246,226,180,.5) 62%,rgba(230,200,230,.22) 80%,transparent)}
  .moon-ball{position:absolute;inset:11%;border-radius:50%;background:radial-gradient(circle at 36% 30%,#f5e3b8,#e0bf86 70%,#c79f78)}
  .moon>canvas{-webkit-mask-image:radial-gradient(closest-side,#000 77%,transparent 78.5%);mask-image:radial-gradient(closest-side,#000 77%,transparent 78.5%)}
  .moon>svg{position:absolute;z-index:1;left:23%;top:38%;width:54%}
  .moon>.art{position:absolute;z-index:2;left:29%;top:-5%;width:64%;rotate:13deg}
  .moon>i{position:absolute;z-index:2;right:3%;top:26%;font:700 22px var(--display);color:#f0e0b4;opacity:0;animation:snore 4.5s ease-out infinite}
  .moon>i+i{animation-delay:1.5s}.moon>i+i+i{animation-delay:3s}
  @keyframes snore{0%{opacity:0;transform:translate(-30px,20px) scale(.5)}25%{opacity:.9}100%{opacity:0;transform:translate(14px,-56px) scale(1.35)}}
  .moon-facts{width:fit-content;max-width:100%;margin:22px auto 0;padding:8px 22px;border-radius:99px;text-align:center;font-family:var(--hand);font-weight:700;font-size:clamp(14px,3.9vw,22px);color:#4b3f78;background:#efe3c8}
  .sky-window{position:relative;display:flex;align-items:flex-end;justify-content:center;max-width:820px;height:min(62svh,540px);margin:0 auto;overflow:hidden;border:8px solid #fcf6f2;border-radius:44px;background:linear-gradient(#a4c6e8,#f2cadc);box-shadow:0 20px 40px rgba(110,90,170,.28)}
  .sky-words{position:relative;z-index:2;max-width:560px;margin:0 16px 18px;padding:14px 22px;border-radius:26px;text-align:center;font-family:var(--hand);font-weight:700;font-size:clamp(18px,4.6vw,23px);line-height:1.4;color:var(--ink);background:rgba(252,246,242,.92);text-wrap:balance}
  .sky-words.arrive{animation:words-in .9s cubic-bezier(.2,.8,.2,1) both}
  @keyframes words-in{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
  .sky-choices{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:22px auto 0;max-width:640px}
  .sky-choices button{min-height:48px;padding:0 22px;border:2px solid #e69ab7;border-radius:99px;font-weight:700;color:var(--ink);background:#fcf6f2;transition:background .3s,color .3s}
  .sky-choices button:hover{background:rgba(190,115,145,.16)}
  .sky-choices button[aria-pressed="true"]{color:#fcf6f2;background:#b34772;border-color:#b34772}
  .js .booth-row{display:block;margin-top:34px;text-align:center}
  .booth-note{max-width:420px;margin:12px auto 0;font-size:14px;color:var(--soft)}
  .reply-extra{margin:0;text-align:center;font-size:15px;color:var(--gold2)}
  .reply-extra:empty{display:none}
  .wish-form.sent .reply-extra{display:none}
  .wish-form textarea{min-height:120px}
  .lanterns{position:fixed;inset:0;z-index:92;width:100%;height:100%;pointer-events:none}

  /* ---------- Letter ---------- */
  @keyframes bob{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-8px) rotate(1deg)}}
  .envelope{display:none}
  .js .envelope{display:block;position:relative;width:min(340px,86vw);aspect-ratio:3/2;margin:0 auto;cursor:pointer;animation:bob 3s ease-in-out infinite;transition:opacity .6s .5s,transform .6s .5s}
  .env-back{position:absolute;inset:0;border-radius:18px;background:#e39fb8}
  .env-front{position:absolute;inset:0;border-radius:18px;background:linear-gradient(160deg,#f4d2df,#ebb1c6);clip-path:polygon(0 0,50% 56%,100% 0,100% 100%,0 100%);z-index:2}
  .envelope{filter:drop-shadow(0 22px 30px rgba(120,70,95,.23))}
  .env-flap{position:absolute;left:0;right:0;top:0;height:62%;background:linear-gradient(#e8a1bc,#f1c5d5);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;z-index:3;transition:transform .7s ease}
  .seal{position:absolute;left:50%;top:52%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;z-index:4;display:grid;place-items:center;font-size:26px;
    font-family:var(--script);font-size:34px;color:#fcf6f2;text-shadow:0 1px 2px rgba(150,20,80,.6);border-radius:47% 53% 50% 50%/52% 48% 54% 46%;background:radial-gradient(circle at 34% 28%,#b45a80,#9a3c67 55%,#7f2d51);box-shadow:0 4px 10px rgba(120,70,95,.2),inset 0 0 0 4px rgba(252,246,242,.14)}
  .letter.opened .env-flap{transform:rotateX(180deg);z-index:1}
  .letter.opened .envelope{opacity:0;transform:translateY(40px) scale(.9);pointer-events:none;animation:none}
  .env-hint{text-align:center;color:var(--muted);font-size:14px;margin:16px 0 0}
  .letter.opened .env-hint,.letter.gone .envelope,.letter.gone .env-hint{display:none}
  .paper{max-width:640px;margin:0 auto;padding:38px 30px 34px;border:3px solid #edb9cd;border-radius:28px;color:var(--ink);font-family:var(--hand);font-size:clamp(17px,3.8vw,19.5px);line-height:32px;
    background:repeating-linear-gradient(transparent 0 31px,rgba(200,135,160,.35) 31px 32px),linear-gradient(160deg,#fcf6f2,#f7dee8);
    box-shadow:0 30px 80px rgba(120,70,95,.2);rotate:-.6deg}
  .paper p{margin:0 0 32px}
  .paper .dear{font-weight:700;font-size:1.25em}
  .paper .sign{text-align:right;font-weight:700;margin:0}
  .js .letter:not(.gone) .paper{display:none}
  .js .letter.gone .paper{animation:unfold .9s cubic-bezier(.2,.8,.2,1) both}
  @keyframes unfold{from{opacity:0;transform:translateY(30px) scaleY(.6)}}

  /* ---------- Finale ---------- */
  .finale{text-align:center;padding:120px 20px 80px}
  .finale{min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .finale .big{font-family:var(--script);font-size:clamp(48px,11.5vw,110px);line-height:1.3;margin:16px 0 0;color:var(--gold2)}
  .finale .line{max-width:560px;margin:14px auto 30px;font-weight:700;font-size:18px;color:var(--ink)}
  footer{text-align:center;padding:30px 20px 110px;color:var(--muted);font-size:14px}
  footer p{margin:0}

  /* ---------- Music + lightbox ---------- */
  .music{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:80;display:flex;align-items:center;gap:10px;padding:12px 18px;border:1px solid var(--line);border-radius:999px;
    color:var(--ink);font-weight:600;font-size:14px;background:rgba(252,246,242,.95);box-shadow:0 12px 34px rgba(120,70,95,.18)}
  .js .music[data-storyly-music=""]{display:none}
  .wish-form{display:grid;gap:14px;max-width:560px;margin:0 auto;text-align:left}
  .wish-form label{font-weight:700}
  .wish-form textarea{width:100%;min-height:170px;padding:18px;border:2px solid #e69ab7;border-radius:22px;resize:vertical;font-family:var(--hand);font-size:19px;line-height:1.5;color:var(--ink);background:linear-gradient(160deg,#fcf6f2,#f7dee8)}
  .wish-form textarea:focus-visible,button:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
  .wish-form .small{margin:0;font-size:14px;color:var(--soft)}
  .wish-form.sent :is(label,textarea,.btn,.small){display:none}
  .wish-form [role="status"]{margin:0;font-family:var(--hand);font-size:20px;text-align:center;color:var(--gold2)}
  .js .wish-form [data-storyly-slot="wish-thanks"]{display:none}
  .js .wish-form.sent [data-storyly-slot="wish-thanks"]{display:block}
  .eq{display:flex;align-items:flex-end;gap:3px;height:16px}
  .eq i{width:3px;height:30%;border-radius:2px;background:var(--pink)}
  .music.sl-playing .eq i{animation:eq .9s ease-in-out infinite alternate}
  .eq i:nth-child(2){animation-delay:-.3s!important}.eq i:nth-child(3){animation-delay:-.6s!important}.eq i:nth-child(4){animation-delay:-.15s!important}
  @keyframes eq{from{height:20%}to{height:100%}}
  .music .sl-on{display:none}
  .music.sl-playing{padding:0;width:48px;height:48px;justify-content:center}
  .music.sl-playing .sl-on{display:none}
  .music.sl-playing .sl-off{display:none}
  /* Dots: a splash of paint to tap, then a full-screen view */
  #dots{text-align:center}
  .splat-open{position:relative;display:grid;place-items:center;width:min(92vw,460px);aspect-ratio:1;margin:0 auto;padding:0;border:0;background:none;color:var(--ink);-webkit-tap-highlight-color:transparent}
  .splat-open canvas{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 18px 24px rgba(120,70,95,.23))}
  .splat-open span{position:relative;max-width:46%;margin-bottom:8%;color:#fcf6f2;font-family:var(--display);font-weight:700;font-size:clamp(24px,7vw,32px);line-height:1.15;text-shadow:0 2px 10px rgba(170,30,90,.55)}
  html:not(.js) .splat-open{aspect-ratio:auto;padding:26px;border-radius:40px;background:#d56e95}
  .js .splat-open.in canvas{animation:wet 3.4s ease-in-out infinite}
  @keyframes wet{50%{scale:1.035;rotate:1.2deg}}
  .dots-photos{display:flex;gap:10px;max-width:520px;margin:24px auto 0}
  .dots-photos img{flex:1;min-width:0;aspect-ratio:4/5;object-fit:cover;border-radius:12px}
  .js .dots-photos{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;opacity:0;pointer-events:none}
  .splash{display:none}
  /* Opens like paint spreading from the finger */
  .js .splash{position:fixed;inset:0;z-index:96;display:block;width:100%;height:100%;background:radial-gradient(90% 70% at 50% 46%,#fcf6f2,#f3d0e0 80%);
    visibility:hidden;clip-path:circle(0 at var(--x,50%) var(--y,50%));transition:clip-path .6s cubic-bezier(.5,0,.2,1),visibility 0s .6s}
  .js .splash.show{visibility:visible;transition:clip-path .6s cubic-bezier(.5,0,.2,1),visibility 0s;clip-path:circle(150vmax at var(--x,50%) var(--y,50%))}
  .splash canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
  .splash-wait{position:absolute;inset:0;display:grid;place-items:center;margin:0;font-family:var(--hand);font-size:22px;color:var(--gold2);pointer-events:none;opacity:0}
  .waiting .splash-wait{opacity:1;transition:opacity .4s .5s}
  .splash-next{position:absolute;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));translate:-50% 0}
  .waiting .splash-next,.splash-next[hidden]{display:none}

  /* Full screen */
  .expand{position:absolute;right:12px;top:12px;z-index:3;display:grid;place-items:center;width:46px;height:46px;padding:0;border:1px solid rgba(190,115,145,.6);border-radius:50%;color:var(--gold2);background:rgba(252,246,242,.92)}
  .expand-bg{top:20px;right:16px}
  .hero>.expand-bg,.hero .bg .expand{top:56px;right:auto;left:14px}
  .lb-close{position:absolute;z-index:2;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));width:46px;height:46px;border:0;border-radius:50%;font-size:28px;line-height:1;color:var(--gold2);background:rgba(252,246,242,.92)}
  .js .lb.full{padding:0;background:#000}
  .js .lb.full video{width:100%;height:100%;max-height:none;border-radius:0;object-fit:contain}
  .song-credit{display:block;margin-top:14px;color:var(--muted);font-size:13px}

  .lb{display:none}
  .js .lb{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(255,226,239,.95);
    opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s;cursor:zoom-out}
  .js .lb.show{opacity:1;visibility:visible}
  .lb [hidden]{display:none}
  .lb :is(img,video){max-height:86vh;border-radius:14px;box-shadow:0 30px 90px rgba(120,70,95,.27);transform:scale(.92);transition:transform .35s cubic-bezier(.2,.7,.2,1)}
  .lb.show :is(img,video){transform:none}

  /* ---------- Teddy ---------- */
  .teddy-stage{position:relative;width:min(94vw,520px);height:min(60svh,500px);margin:0 auto;touch-action:pan-y;cursor:pointer}
  .teddy-stage>canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .7s}
  .teddy-stage::before{content:"";position:absolute;left:8%;right:8%;bottom:0;height:17%;border-radius:50%;background:radial-gradient(closest-side,#fcf6f2 62%,#e69ab7 63% 72%,#fcf6f2 73% 84%,rgba(120,70,95,.16) 85%,transparent)}
  .teddy-flat{position:absolute;left:50%;bottom:6%;width:auto;height:88%;translate:-50% 0}
  .is-3d .teddy-flat{opacity:0;transition:opacity .5s}
  .teddy-stage.is-3d>canvas{opacity:1}
  .js .teddy-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:24px}
  .hugs{min-height:1.6em;margin:20px 0 0;text-align:center;font-family:var(--hand);font-weight:700;font-size:20px;color:var(--gold2)}

  /* ---------- Chocolate box ---------- */
  .choco-box{position:relative;width:min(92vw,440px);margin:0 auto;perspective:1100px}
  .choco-tray{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:18px;border:8px solid #d87da0;border-radius:38px;background:linear-gradient(160deg,#f5d7e3,#edb9cd);box-shadow:inset 0 8px 18px rgba(130,30,80,.28),0 12px 0 #b86186,0 30px 40px rgba(120,70,95,.35)}
  .choco{padding:0;border:0;border-radius:50%;background:none;transition:transform .25s}
  .choco svg{display:block;width:100%;height:auto}
  .choco:not(.eaten):hover{transform:translateY(-4px)}
  .choco-top{transform-box:view-box;transform-origin:50% 50%}
  .choco.biting .choco-top{animation:lift 1.25s ease both}
  .choco.eaten .choco-top{display:none}
  .choco.eaten{cursor:default}
  @keyframes lift{0%{transform:none}25%{transform:translateY(-8px) scale(1.16) rotate(-4deg)}50%{transform:translateY(-8px) scale(1.16) rotate(5deg)}100%{transform:translateY(-8px) scale(1.12)}}
  .choco-middle{display:grid;place-items:center}
  .choco-middle .art{width:84%;height:auto}
  .choco-lid{display:none}
  .js .choco-lid{position:absolute;z-index:2;inset:-8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:20px;border:0;border-radius:44px;color:#fcf6f2;transform-origin:50% 0;transition:transform 1.1s cubic-bezier(.5,0,.2,1),opacity .4s .75s,visibility 0s 1.15s;
    background:linear-gradient(90deg,transparent 43%,rgba(252,246,242,.75) 43% 57%,transparent 57%),radial-gradient(circle at 30% 20%,#e69ab7,#ce6b93 70%);box-shadow:inset 0 4px 0 rgba(252,246,242,.45),0 18px 30px rgba(120,70,95,.35)}
  .choco-lid .art{width:46%;height:auto;animation:bob-art 3s ease-in-out infinite}
  .choco-lid span{padding:6px 20px;border-radius:99px;font-family:var(--display);font-weight:700;font-size:20px;color:var(--gold2);background:#fcf6f2}
  .choco-box.open .choco-lid{transform:rotateX(112deg);opacity:0;visibility:hidden}
  .js .choco-box:not(.open) .choco{visibility:hidden}
  .choco-note{min-height:3.2em;margin:34px auto 0;max-width:420px;text-align:center;font-weight:600;color:var(--soft)}
  .choco-more{display:flex;width:fit-content;margin:8px auto 0}
  .choco-more[hidden]{display:none}

  /* ---------- Balloons ---------- */
  .pops{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:620px;margin:0 auto}
  .pop{position:relative;padding:0;border:0;background:none;animation:bob-art 4.4s ease-in-out infinite;animation-delay:calc(var(--i)*-.9s)}
  .pop .art{width:min(100%,124px);margin:0 auto;filter:hue-rotate(var(--hue))}
  .pop.popped{pointer-events:none;animation:none}
  .pop.popped .art{animation:burst .3s ease-out both}
  @keyframes burst{to{scale:1.5;opacity:0}}
  html:not(.js) .pops .setup{grid-column:1/-1}

  /* ---------- Bigger screens ---------- */
  /* ---------- Little moments ---------- */
  .rider{position:fixed;z-index:86;left:0;top:1px;width:40px;height:auto;margin-left:-20px;pointer-events:none}
  .progress{position:fixed;left:0;right:0;top:0;z-index:85;height:8px;background:#eca0ba;transform:scaleX(0);transform-origin:left;pointer-events:none}
  .btn{overflow:hidden}
  .btn:not(.splash-next){position:relative}
  .ripple{position:absolute;width:20px;height:20px;margin:-10px;border-radius:50%;background:rgba(252,246,242,.55);pointer-events:none;animation:ripple .7s ease-out forwards}
  @keyframes ripple{to{transform:scale(22);opacity:0}}
  [role="button"]:focus-visible{outline:3px solid var(--gold);outline-offset:4px}

  /* Headings rise word by word, the first one letter by letter */
  .word{display:inline-block;white-space:nowrap}
  .bit{display:inline-block}
  .js .head .bit{opacity:0;transform:translateY(.55em) rotate(5deg);filter:blur(5px);transition:opacity .7s,transform .8s cubic-bezier(.2,.8,.2,1),filter .7s;transition-delay:calc(.12s + var(--i)*70ms)}
  .js .head.in .bit{opacity:1;transform:none;filter:none}
  .js .hb{perspective:600px}
  .js .hb .bit{opacity:0;transform-origin:50% 100%}
  .js.begun .hb .bit{animation:stand 1s cubic-bezier(.2,1.2,.3,1) both;animation-delay:calc(.25s + var(--i)*55ms)}
  @keyframes stand{from{opacity:0;transform:translateY(60%) rotateX(-85deg)}to{opacity:1;transform:none}}

  /* Her name is written in gold, with light passing over it */
  .js .hero .name{padding:0 .12em;background:linear-gradient(100deg,var(--gold2) 42%,#eaacc4 50%,var(--gold2) 58%) 100% 0/260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;
    filter:drop-shadow(0 2px 0 #fcf6f2);cursor:pointer;clip-path:inset(-30% 100% -30% -10%);transition:none}
  .js.begun .hero .name{animation:write 1.9s 1.1s cubic-bezier(.6,0,.3,1) both,light 7s 3.4s ease-in-out infinite}
  .js.begun .hero .name.glint{clip-path:none;animation:light 1.1s ease-in-out,light 7s 2s ease-in-out infinite}
  @keyframes write{from{clip-path:inset(-30% 100% -30% -10%)}to{clip-path:inset(-30% -10% -30% -10%)}}
  @keyframes light{0%{background-position:100% 0}40%,100%{background-position:0 0}}

  .leans{transform:perspective(900px) rotateX(var(--lean-x,0deg)) rotateY(var(--lean-y,0deg))!important;transition:transform .25s ease-out}
  .leans::after{content:"";position:absolute;inset:0;z-index:2;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(circle at var(--shine-x,50%) var(--shine-y,50%),rgba(252,246,242,.28),transparent 55%)}
  .leans:hover::after{opacity:1}
  .js .stat[role="button"],.js .wcard[role="button"]{cursor:pointer}
  .stat.beat b{animation:beat .7s ease}
  @keyframes beat{20%,60%{scale:1.16}40%{scale:.96}}

  /* Polaroids fall onto the page; the line of memories is drawn while scrolling */
  @keyframes arrive{from{scale:0}}

  /* Popups: a paper note */
  .note-pop{position:fixed;inset:0;z-index:97;display:grid;place-items:center;padding:20px;background:rgba(120,50,100,.5);opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s .3s}
  .note-pop.show{opacity:1;visibility:visible;transition:opacity .3s,visibility 0s}
  .note-card{position:relative;width:min(100%,420px);max-height:calc(100vh - 40px);max-height:calc(100dvh - 40px);overflow-y:auto;padding:26px 28px 34px;border:4px solid #edb9cd;border-radius:36px;text-align:center;color:var(--ink);
    background:linear-gradient(160deg,#fcf6f2,#f5d8e4);box-shadow:0 30px 80px rgba(120,70,95,.27);transform-origin:50% 0}
  .note-card>.art{width:132px;height:112px;margin:0 auto 10px;object-fit:contain}
  .show .note-card{animation:unfold .7s cubic-bezier(.2,1.1,.3,1) both}
  @keyframes unfold{from{opacity:0;transform:perspective(900px) rotateX(-75deg) translateY(-30px)}}
  .note-kicker{margin:0;font-family:var(--hand);font-size:18px;font-weight:700;color:var(--gold)}
  .note-kicker:empty,.note-text:empty{display:none}
  .note-card h3{color:var(--gold2);margin:4px 0 14px;font-family:var(--display);font-size:30px;line-height:1.15;overflow-wrap:anywhere}
  .note-text{margin:0 0 24px;font-family:var(--hand);font-size:20px;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere}
  .note-close{position:absolute;right:6px;top:6px;width:44px;height:44px;border:0;border-radius:50%;font-size:26px;line-height:1;color:var(--ink);background:none}
  .note-card.grand{border-color:#e4c679;background:linear-gradient(160deg,#f3efd0,#f2cddc 60%,#dbcff3);box-shadow:0 0 0 8px rgba(252,246,242,.7),0 30px 60px rgba(120,50,100,.4)}
  .grand .note-kicker,.grand h3{color:var(--gold2)}
  .whisper{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));z-index:98;width:max-content;max-width:calc(100vw - 32px);margin:0;padding:12px 22px;border-radius:999px;font-family:var(--hand);font-size:19px;line-height:1.3;text-align:center;
    color:var(--ink);background:linear-gradient(160deg,#fcf6f2,#f5d8e4);box-shadow:0 14px 34px rgba(120,70,95,.23);translate:-50% 30px;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .4s,translate .5s cubic-bezier(.2,1.3,.4,1),visibility 0s .5s}
  .whisper.show{translate:-50% 0;opacity:1;visibility:visible;transition-delay:0s}

  /* Wrapped as a story */
  .story-start{margin-top:8px}
  .story{position:fixed;inset:0;z-index:96;background-size:cover;opacity:0;visibility:hidden;scale:.94;transition:opacity .3s,scale .4s cubic-bezier(.2,.8,.2,1),visibility 0s .3s;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  .story.show{opacity:1;visibility:visible;scale:1;transition:opacity .3s,scale .4s cubic-bezier(.2,.8,.2,1),visibility 0s}
  .story::before{content:"";position:absolute;width:130vmax;height:130vmax;left:50%;top:50%;margin:-65vmax;border-radius:38%;pointer-events:none;background:conic-gradient(rgba(252,246,242,.16),transparent 25%,rgba(252,246,242,.1) 50%,transparent 75%,rgba(252,246,242,.16));animation:turn 24s linear infinite}
  .story{overflow:hidden}
  @keyframes turn{to{rotate:1turn}}
  .story-bars{position:absolute;z-index:3;left:14px;right:14px;top:calc(12px + env(safe-area-inset-top));display:flex;gap:5px}
  .story-bars i{flex:1;height:3px;border-radius:3px;overflow:hidden;background:color-mix(in srgb,currentColor 30%,transparent)}
  .story-bars b{display:block;height:100%;background:currentColor;transform:scaleX(0);transform-origin:left}
  .story .lb-close{z-index:4;top:calc(26px + env(safe-area-inset-top))}
  .story-stage{position:absolute;inset:0;z-index:1;display:grid;place-items:center;padding:90px 30px 70px}
  .story-card{display:flex;flex-direction:column;gap:18px;width:min(100%,620px);text-align:left}
  .story-card>*{margin:0;animation:story-in .8s cubic-bezier(.2,.9,.2,1) both;animation-delay:calc(var(--i)*170ms)}
  @keyframes story-in{from{opacity:0;transform:translateY(60px) scale(.92)}}
  .story-card small{font-size:16px;opacity:.85}
  .story-card h3{font-size:clamp(22px,6vw,34px);font-weight:600}
  .story-card .big{font-family:var(--display);font-weight:800;font-size:clamp(52px,15vw,112px);line-height:1.02;overflow-wrap:anywhere}
  .story-card .note{font-size:clamp(18px,5vw,26px);font-weight:500}
  .story-side{position:absolute;z-index:2;top:0;bottom:0;padding:0;border:0;background:none;touch-action:manipulation}
  .story-back{left:0;width:32%}
  .story-forward{right:0;width:68%}
  .story-side:focus-visible{outline-offset:-8px}

  /* Photo viewer */
  .js .lb{flex-direction:column;gap:14px;touch-action:pan-y;transition:opacity .3s,visibility 0s .3s}
  .js .lb.show{transition:opacity .3s,visibility 0s}
  .lb img{cursor:default;-webkit-user-drag:none;user-select:none;-webkit-user-select:none}
  .lb img.enter{animation:photo-in .5s cubic-bezier(.2,.9,.2,1) both}
  @keyframes photo-in{from{opacity:0;translate:0 24px;scale:.94}}
  .lb-caption{margin:0;font-family:var(--hand);font-size:21px;color:var(--ink);text-align:center}
  .lb-caption:empty,.full .lb-caption{display:none}
  .like{position:absolute;z-index:3;width:130px;margin:-60px 0 0 -65px;pointer-events:none;animation:like 1.1s cubic-bezier(.2,1.4,.4,1) both}
  .like path,.secret path,.hunt path{fill:#d15d7a}
  .like svg{display:block;filter:drop-shadow(0 10px 24px rgba(120,70,95,.23))}
  @keyframes like{0%{scale:0;rotate:-18deg}30%{scale:1.15;rotate:6deg}65%{scale:1;opacity:1}100%{scale:1.1;translate:0 -70px;opacity:0}}

  /* Letters to open later */
  .when-row{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;max-width:1000px;margin:0 auto}
  .when-card{position:relative;display:flex;align-items:flex-end;justify-content:center;width:100%;aspect-ratio:1/1.3;padding:0 12px 20px;border:4px solid #fcf6f2;border-radius:26px;overflow:hidden;color:var(--ink);font-weight:700;font-family:var(--hand);font-size:clamp(18px,5vw,22px);line-height:1.2;
    background:linear-gradient(160deg,#fcf6f2,#edb9cd);box-shadow:0 18px 34px rgba(120,70,95,.2);transition:translate .35s cubic-bezier(.2,1.3,.4,1),rotate .35s}
  .when:nth-child(odd) .when-card{rotate:-1.6deg}
  .when:nth-child(even) .when-card{rotate:1.6deg}
  .when-card:hover{translate:0 -8px;rotate:0deg}
  .when-flap{position:absolute;inset:0 0 auto;height:52%;clip-path:polygon(0 0,100% 0,50% 100%);background:linear-gradient(rgba(190,115,145,.75),rgba(255,190,216,.95));transform-origin:top;transition:transform .6s ease}
  .when-seal{position:absolute;left:50%;top:36%;width:46px;height:46px;margin-left:-23px;border-radius:47% 53% 50% 50%/52% 48% 54% 46%;background:radial-gradient(circle at 34% 28%,#eaacc3,#d87da0 55%,#c05e87);box-shadow:0 4px 10px rgba(120,70,95,.18),inset 0 0 0 5px rgba(252,246,242,.35);transition:scale .4s,opacity .4s}
  .when:nth-child(2) .when-card{background:linear-gradient(160deg,#fcf6f2,#b5d4ed)}
  .when:nth-child(3) .when-card{background:linear-gradient(160deg,#fcf6f2,#c8b9ee)}
  .when:nth-child(4) .when-card{background:linear-gradient(160deg,#fcf6f2,#b4e0cd)}
  .when:nth-child(2) :is(.when-flap,.when-seal){filter:hue-rotate(-130deg)}
  .when:nth-child(3) :is(.when-flap,.when-seal){filter:hue-rotate(-75deg)}
  .when:nth-child(4) :is(.when-flap,.when-seal){filter:hue-rotate(175deg)}
  .when-card.opened .when-flap{transform:scaleY(-.35)}
  .when-card.opened .when-seal{scale:1.4;opacity:0}

  /* A torn coupon */
  .js .ticket .t-stub{transition:transform .6s cubic-bezier(.3,1.3,.5,1);transform-origin:0 100%}
  .js .ticket.redeemed .t-stub{transform:translateX(9px) rotate(5deg)}
  .js .ticket.redeemed .t-main{opacity:.72}

  /* Hidden hearts */
  .secret{position:absolute;z-index:2;display:grid;place-items:center;width:46px;height:46px;padding:0;border:0;background:none}
  .secret svg{width:22px;opacity:.55;filter:drop-shadow(0 0 5px rgba(239,63,107,.9));animation:peek 5s ease-in-out infinite;animation-delay:calc(var(--i)*-1.1s)}
  @keyframes peek{0%,72%,100%{scale:.85;opacity:.5}80%{scale:1.3;opacity:1}88%{scale:1}94%{scale:1.2;opacity:1}}
  .secret.found svg{animation:none;opacity:1}
  .secret.found path{fill:var(--gold)}
  .hunt{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:80;display:flex;align-items:center;gap:8px;min-height:46px;padding:8px 16px;border:2px solid #e69ab7;border-radius:999px;color:var(--ink);background:rgba(252,246,242,.95);font-weight:600;font-size:15px;
    font-variant-numeric:tabular-nums;translate:0 90px;visibility:hidden;transition:translate .6s cubic-bezier(.2,1.3,.4,1),visibility 0s .6s}
  .hunt.show{translate:0 0;visibility:visible;transition-delay:0s}
  .hunt svg{width:19px}
  .hunt.bump svg{animation:beat .7s ease}

  @media (min-width:760px){.when-row{grid-template-columns:repeat(4,1fr)}}
  @media (min-width:760px){
    section{padding:140px 32px 150px}
    .stats{grid-template-columns:repeat(4,1fr)}
    .stat b{font-size:27px}
    .js .gate{padding-bottom:70px;gap:8px}
    .gift-stage{--g:min(34svh,330px)}
    .gate .gate-title{font-size:min(6vw,9svh)}
    .hero-copy{max-width:1100px}
    .hero:not(.with-portrait){padding:44px 24px 150px}
    .hero-bear{height:25svh;margin-bottom:4px}
    .hb{font-size:min(7vw,12svh)}
    .name{font-size:min(8vw,14svh)}
    .with-portrait{display:grid;grid-template-columns:1.25fr 1fr;align-items:center;gap:20px;padding:80px max(48px,calc(50vw - 600px));text-align:left}
    .with-portrait .portrait{order:2;width:min(34vw,58svh,460px)}
    .with-portrait .hero-text{margin-left:0}
    .with-portrait .hb{font-size:min(7vw,15svh)}
    .with-portrait .name{font-size:min(8.6vw,19svh)}
    .with-portrait .age-ghost{right:max(24px,calc(50vw - 610px))}
    .carousel{grid-template-columns:repeat(3,1fr);gap:40px 28px}
    .js .carousel{--card:330px}
    .reasons{grid-template-columns:repeat(3,1fr);gap:18px}
    .flip,.js .flip .inner{min-height:240px}
    .memories{max-width:920px}
    .memory{min-height:min(72svh,640px);padding:120px 48px 46px}
    .scratch-row{grid-template-columns:repeat(auto-fit,minmax(0,330px))}
    .coupons{grid-template-columns:1fr 1fr}
    .wrapped-row{justify-content:flex-start;padding-left:max(20px,calc(50vw - 540px))}
  }
  @media (prefers-reduced-motion:reduce){
    .js .hb .bit,.js .head .bit{opacity:1;transform:none;filter:none}
    .js .hero .name{clip-path:none}
    .story::before{display:none}
    *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
  }
${SCENE_CSS}
</style>
</head>
<body>
  <canvas id="fx" aria-hidden="true"></canvas>

  <!-- Gift intro (only on the live page) -->
  <div class="gate" id="gate" role="dialog" aria-label="Surprise" data-storyly-feature="Opening">
    ${scene("gate", [["cloud", "left:-30px;top:7%;width:170px", "drift"], ["puff", "right:-46px;top:15%;width:170px", "drift"], ["star", "left:10%;top:27%;width:48px", "bob"], ["heart", "right:10%;top:34%;width:42px", "bob"], ["balloon", "right:7%;top:3%;width:54px", "sway"], ["bunny", "inset:auto auto 52px 5%;width:min(19vw,120px)"], ["cat", "inset:auto 5% 52px auto;width:min(23vw,146px)"]])}
    <div class="cover"><img src="${NO_PHOTO}" alt="" data-storyly-media="" data-storyly-slot="bg-gate" data-storyly-label="Background: shuruaat (photo/video)"></div>
    <div class="gift-stage" aria-hidden="true">
      <i class="gift-glow"></i>
      ${art("box-back", "", "", true)}
      <div class="gift-sweets"></div>
      <div class="gift-teddy"><div class="gift-pose">${art("teddy", "gift-still", "", true)}${art("teddy-wave", "gift-wave", "", true)}<span class="gift-name" data-storyly-recipient="">Maalkin</span></div></div>
      ${art("box-front", "", "", true)}
      ${art("box-lid", "gift-lid", "", true)}
      ${art("heart", "gift-heart", "", true)}
    </div>
    <p class="gate-title"><span data-storyly-slot="gate-title" data-storyly-label="Intro: naam se pehle">Suniye…</span> <span data-storyly-recipient="">Maalkin</span></p>
    <p class="gate-text" data-storyly-slot="gate-text" data-storyly-label="Intro: message">Aaj ke din ke liye maine aapke liye kuch banaya hai. Jab aapka mann ho, ise kholiye.</p>
    <button class="btn gate-btn" type="button" data-storyly-slot="gate-button" data-storyly-label="Intro: button">Surprise kholiye</button>
    <p class="gate-hint"> Sound on kar lijiye</p>
  </div>

  <!-- Hero -->
  <header class="hero" id="top" data-storyly-feature="Happy Birthday">
    ${scene("hero", [["cloud", "left:-40px;top:9%;width:170px", "drift"], ["puff", "right:-70px;top:30%;width:190px", "drift"], ["balloon", "left:5%;top:28%;width:56px", "bob"], ["balloon", "right:5%;top:47%;width:48px;filter:hue-rotate(-95deg)", "sway"], ["bunny", "inset:auto auto 46px 5%;width:min(17vw,116px)"], ["cat", "inset:auto 5% 46px auto;width:min(21vw,142px)"]])}
    ${background("hero", "Happy Birthday")}
    <div class="portrait"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Birthday girl" data-storyly-slot="hero-photo" data-storyly-label="Hero: photo ya video">${art("bow", "portrait-bow")}${art("teddy", "portrait-bear")}${art("strawberry", "portrait-berry")}</div>
    ${art("teddy", "hero-bear bob")}
    <span class="age-ghost" data-age="" aria-hidden="true">22</span>
    <div class="hero-copy">
      <span class="badge reveal">Level <span data-age>22</span> Unlocked</span>
      <p class="eyebrow reveal d1" data-storyly-slot="hero-date" data-storyly-label="Hero: date line">30 November · Aaj ka din sirf aapka hai</p>
      <h1 class="hb reveal d1" data-storyly-slot="hero-heading" data-storyly-label="Hero: big heading">Happy Birthday</h1>
      <p class="name reveal d2" data-storyly-recipient="">Maalkin</p>
      <p class="tagline reveal d2" data-storyly-slot="hero-tagline" data-storyly-label="Hero: tagline">Aapko janamdin bahut-bahut mubarak ho, meri Precious Girl</p>
      <p class="hero-text reveal d3" data-storyly-slot="hero-text" data-storyly-label="Hero: short message">Aaj duniya ki sabse pyaari aur sabse khaas insaan ka birthday hai. Aaj ka din poore pyaar aur izzat ke saath aapke naam.</p>
      <p class="scroll-cue">Neeche scroll kijiye ↓</p>
    </div>
    ${textSetting("compliments", "Naam par tap: taareefein ( | se alag kijiye)", "Aap hain toh sab kuch hai | Aap bahut pyaari hain | Aaj ka chaand bhi aapke aage pheeka hai | Maalkin, aapka hukum sar aankhon par | Aapki smile bahut anmol hai")}
  </header>

  <!-- Ticker -->
  <div class="marquee" aria-hidden="true" data-storyly-feature="Pink ticker"><div class="track">
    <span data-storyly-slot="ticker-1" data-storyly-label="Ticker: pink line">Birthday Queen ✦ Maalkin ✦ Precious Girl ✦ Shehzaadi ✦ Main Character ✦</span>
  </div></div>
  <div class="marquee alt" aria-hidden="true" data-storyly-feature="Chocolate ticker"><div class="track">
    <span data-storyly-slot="ticker-2" data-storyly-label="Ticker: chocolate line">Rani Sahiba ✦ Sabse Pyaari ✦ Sabse Khaas ✦ Noor ✦ Sabse Anmol ✦</span>
  </div></div>

  <!-- The apology: early on, plain and serious. Nothing here asks to be forgiven -->
  <section id="sorry" data-storyly-feature="Dil se maafi">
    ${scene("sorry", [["puff", "left:-30px;top:26px;width:140px", "drift"], ["puff", "right:-34px;top:60px;width:130px", "drift"]])}
    ${background("sorry", "maafi")}
    <div class="head reveal">
      <span class="kicker">Sabse zaroori baat</span>
      <h2 data-storyly-slot="sorry-heading" data-storyly-label="Maafi: heading">Main aapse dil se maafi chahta hoon</h2>
      <p class="sub" data-storyly-slot="sorry-text" data-storyly-label="Maafi: message">Hamare beech jo hua, usme meri wajah se aapko jo takleef pahunchi, uska mujhe sach mein afsos hai. Main koi bahana nahi dena chahta.</p>
    </div>
    <div class="reveal">
      ${BROKEN_HEART}
    </div>
    <p class="sorry-done" role="status" data-storyly-slot="sorry-done" data-storyly-label="Maafi: dil judne ke baad">Nishaan reh jaate hain. Main unhe pyaar aur izzat se bharne ki poori koshish karunga.</p>
    <p class="sorry-hint glass-hint no-js-hide" data-storyly-slot="glass-hint" data-storyly-label="Maafi: sheeshe ki line">Dhundhle sheeshe par ungli pheriye</p>
    <p class="sorry-hint" data-storyly-slot="sorry-hint" data-storyly-label="Maafi: cards ke upar ki line">Jab aapka mann ho, inhe khol kar padhiye</p>
    <div class="sorry-row">
      ${apology(1, "Aapka dil dukhane ke liye", "Meri wajah se aapka dil dukha, iska mujhe bahut afsos hai. Aapki takleef sach hai, aur main use kabhi chhota nahi samjhunga. Mujhe maaf kijiye.")}
      ${apology(2, "Theek se na sunne ke liye", "Mujhe pehle aapki poori baat sunni chahiye thi. Aage se main jawab dene ki jaldi nahi karunga, pehle aapko samjhunga. Mujhe maaf kijiye.")}
      ${apology(3, "Mere shabdon ke liye", "Agar meri kisi baat ya mere lehje se aapko bura laga, toh uski zimmedari meri hai. Aap hamesha izzat ki haqdaar hain. Mujhe maaf kijiye.")}
      ${apology(4, "Samajhne mein der ke liye", "Jo baat mujhe pehle samajhni chahiye thi, use samajhne mein maine der kar di. Aapko intezaar karna pada, iske liye mujhe maaf kijiye.")}
      ${apology(5, "Aur mera aapse waada", "Sirf sorry kehna kaafi nahi hai. Main apni galti sudharne ki koshish karunga, aur yeh baat shabdon se nahi, apne vyavhaar se dikhaunga.")}
    </div>
    ${art("teddy", "sorry-bear")}
    <p class="sorry-end reveal" data-storyly-slot="sorry-end" data-storyly-label="Maafi: aakhri baat">Maaf karna hai ya nahi, aur kab, yeh poori tarah aapka faisla hai. Aap jitna waqt chahein, lijiye. Main aapke faisle ki izzat karunga.</p>
  </section>

  <!-- A fluffy 3D teddy that holds a heart with her name on it -->
  <section id="teddy" data-storyly-feature="Teddy">
    ${scene("teddy", [["heart", "left:14px;top:92px;width:44px", "bob"], ["bow", "right:10px;top:96px;width:66px", "sway"], ["strawberry", "left:16px;bottom:20px;width:54px", "bob"], ["candy", "right:12px;bottom:26px;width:78px", "sway"]], "bunting")}
    ${background("teddy", "teddy")}
    <div class="head reveal">
      <span class="kicker">Aapka naya dost</span>
      <h2 data-storyly-slot="teddy-heading" data-storyly-label="Teddy: heading">Yeh teddy sirf aapka hai</h2>
      <p class="sub" data-storyly-slot="teddy-text" data-storyly-label="Teddy: text">Jab bhi hug ka mann ho, yeh hamesha taiyaar hai. Ise ghuma kar bhi dekhiye</p>
    </div>
    <div class="teddy-stage">${art("teddy", "teddy-flat")}</div>
    <div class="teddy-actions no-js-hide">
      <button class="btn teddy-hug" type="button" data-storyly-slot="teddy-button" data-storyly-label="Teddy: hug button">Teddy ko hug kijiye</button>
      <button class="btn quiet teddy-wave" type="button">Teddy ko hello kahiye</button>
    </div>
    <p class="hugs" role="status"></p>
    ${textSetting("teddy-lines", "Teddy ki baatein ( | se alag kijiye)", "Ek pyaara sa hug, sirf aapke liye | Aap bahut anmol hain | Aap muskuraati rahiye | Aapke saath sab kuch achha lagta hai | Happy Birthday, Maalkin")}
  </section>

  <!-- Time alive -->
  <section id="alive" data-storyly-feature="Counter">
    ${scene("alive", [["cupcake","left:10px;top:14px;width:76px","bob"], ["macaron","right:12px;top:26px;width:76px","sway"], ["donut","right:4%;bottom:26px;width:74px","bob"]])}
    ${background("alive", "counter")}
    <div class="wrap">
      <div class="head reveal">
        <span class="kicker">Fun fact</span>
        <h2 data-storyly-slot="alive-heading" data-storyly-label="Counter: heading">Itne waqt se aap duniya ko khoobsurat bana rahi hain</h2>
        <p class="sub">Born on: <span class="born" data-born="" data-storyly-input="date" data-storyly-rebuild="" data-storyly-slot="birth-date" data-storyly-label="Birth date (jaise 30 November 2004)">30 November 2004</span></p>
      </div>
      <div class="stats">
        <div class="stat glass reveal">${art("cupcake")}<b data-count="days">7,670</b><span>Din</span></div>
        <div class="stat glass reveal d1">${art("icecream")}<b data-count="hours">1,84,080</b><span>Ghante</span></div>
        <div class="stat glass reveal d2">${art("donut")}<b data-count="minutes">1,10,44,800</b><span>Minute</span></div>
        <div class="stat glass reveal d3">${art("heart")}<b data-count="beats">79,52,25,600</b><span>Dil ki dhadkanein</span></div>
      </div>
      ${textSetting("fact-1", "Counter: Din ka popup", "Itne din, aur har din aap pehle se zyada khoobsurat lagti hain.")}
      ${textSetting("fact-2", "Counter: Ghante ka popup", "In ghanton mein aapne na jaane kitne logon ko khushi di hai.")}
      ${textSetting("fact-3", "Counter: Minute ka popup", "Har ek minute ne aapko woh insaan banaya hai, jinki main dil se izzat karta hoon.")}
      ${textSetting("fact-4", "Counter: Dhadkan ka popup", "Dua hai ki aapki har dhadkan sukoon aur khushi se bhari rahe.")}
      <p class="stats-note reveal" data-storyly-slot="alive-note" data-storyly-label="Counter: note">…aur har ek second ke saath aap aur bhi special hoti gayin</p>
    </div>
  </section>

  <!-- The moon as it was on the night of her birth date, worked out by the script -->
  <section id="chaand" data-storyly-feature="Us raat ka chaand">
    ${scene("chaand", [["puff", "left:-60px;top:46%;width:170px;opacity:.5", "drift"], ["puff", "right:-90px;top:52%;width:170px;opacity:.4", "drift"]], "threads")}
    <div class="head reveal">
      <span class="kicker">Asli hisaab se</span>
      <h2 data-storyly-slot="moon-heading" data-storyly-label="Chaand: heading">Jis raat aap aayin, chaand aisa tha</h2>
      <p class="sub" data-storyly-slot="moon-text" data-storyly-label="Chaand: text">Us raat aasmaan mein yahi chaand tha. Aur zameen ko uska sabse khoobsurat chaand mil gaya.</p>
    </div>
    <div class="moon reveal"><div class="moon-ball"></div>
      <svg viewBox="0 0 200 120" aria-hidden="true"><g fill="none" stroke="#5a3a52" stroke-width="5" stroke-linecap="round"><path d="M38 40q17 16 34 0M128 40q17 16 34 0M88 66q12 13 24 0"/></g><g fill="#d9798f" opacity=".6"><ellipse cx="34" cy="68" rx="17" ry="10"/><ellipse cx="166" cy="68" rx="17" ry="10"/></g></svg>
      ${art("cap")}<i aria-hidden="true">z</i><i aria-hidden="true">z</i><i aria-hidden="true">z</i>
    </div>
    <p class="moon-facts" role="status"></p>
  </section>

  <!-- Birthday Wrapped -->
  <section id="wrapped" data-storyly-feature="Birthday Wrapped">
    ${scene("wrapped", [["cherry","left:12px;top:16px;width:68px","sway"], ["icecream","right:18px;top:14px;width:52px","bob"], ["bunny","right:7%;bottom:-18px;width:92px","sway"]])}
    ${background("wrapped", "Birthday Wrapped")}
    <div class="head reveal">
      <span class="kicker">Birthday Wrapped 2026</span>
      <h2 data-storyly-slot="wrapped-heading" data-storyly-label="Wrapped: heading">Aapka saal, ek nazar mein</h2>
      <button class="btn quiet story-start no-js-hide" type="button">Story ki tarah dekhiye</button>
    </div>
    <div class="wrapped-row">
      <article class="wcard">${art("bow")}<small>1 / 6</small><h3 data-storyly-slot="w1-title" data-storyly-label="Wrapped 1: title">Top Title</h3><p class="big" data-storyly-recipient="">Maalkin</p><p class="note" data-storyly-slot="w1-note" data-storyly-label="Wrapped 1: note">Lagaatar 365 din #1 position pe.</p></article>
      <article class="wcard">${art("cup")}<small>2 / 6</small><h3 data-storyly-slot="w2-title" data-storyly-label="Wrapped 2: title">Most Said Line</h3><p class="big" data-storyly-slot="w2-value" data-storyly-label="Wrapped 2: big text">“Main theek hoon”</p><p class="note" data-storyly-slot="w2-note" data-storyly-label="Wrapped 2: note">Aage se main ruk kar dhyaan se poochhunga.</p></article>
      <article class="wcard">${art("bear")}<small>3 / 6</small><h3 data-storyly-slot="w3-title" data-storyly-label="Wrapped 3: title">Mood Breakdown</h3><p class="big" data-storyly-slot="w3-value" data-storyly-label="Wrapped 3: big text">50% Himmat, 50% Pyaar</p><p class="note" data-storyly-slot="w3-note" data-storyly-label="Wrapped 3: note">Total: 100% pure gold</p></article>
      <article class="wcard">${art("icecream")}<small>4 / 6</small><h3 data-storyly-slot="w4-title" data-storyly-label="Wrapped 4: title">Top Craving</h3><p class="big" data-storyly-slot="w4-value" data-storyly-label="Wrapped 4: big text">Momos + Cold Coffee</p><p class="note" data-storyly-slot="w4-note" data-storyly-label="Wrapped 4: note">Jab aap kahein, main le aaunga.</p></article>
      <article class="wcard">${art("star")}<small>5 / 6</small><h3 data-storyly-slot="w5-title" data-storyly-label="Wrapped 5: title">Hours Spent Being Amazing</h3><p class="big" data-storyly-slot="w5-value" data-storyly-label="Wrapped 5: big text">8,760 / 8,760</p><p class="note" data-storyly-slot="w5-note" data-storyly-label="Wrapped 5: note">Saal ke har ek ghante mein.</p></article>
      <article class="wcard">${art("strawberry")}<small>6 / 6</small><h3 data-storyly-slot="w6-title" data-storyly-label="Wrapped 6: title">Biggest Achievement</h3><p class="big" data-storyly-slot="w6-value" data-storyly-label="Wrapped 6: big text">Aapka sabr</p><p class="note" data-storyly-slot="w6-note" data-storyly-label="Wrapped 6: note">Iske liye main dil se shukraguzaar hoon.</p></article>
    </div>
  </section>

  <!-- Photo dump -->
  <section id="photos" data-storyly-feature="Photo dump">
    ${scene("photos", [["daisy","left:12px;top:20px;width:70px","spin"], ["daisy","right:14px;top:36px;width:54px","spin"], ["bear","left:50%;bottom:-32px;width:108px;margin-left:-54px","bob"]])}
    ${background("photos", "photo dump")}
    <div class="head reveal">
      <span class="kicker">Photo dump</span>
      <h2 data-storyly-slot="photos-heading" data-storyly-label="Photos: heading">Kuch anmol yaadein</h2>
      <p class="sub" data-storyly-slot="photos-sub" data-storyly-label="Photos: subheading">Ungli se ghumaiye, aur photo par tap karke badi dekhiye</p>
    </div>
    <div class="carousel reveal">
      <figure class="photo-card"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Photo 1" data-storyly-slot="photo-1" data-storyly-label="Photo 1 (ya video)">${art("bow")}<figcaption data-storyly-slot="caption-1" data-storyly-label="Photo 1: caption">Yeh smile</figcaption></figure>
      <figure class="photo-card"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Photo 2" data-storyly-slot="photo-2" data-storyly-label="Photo 2 (ya video)">${art("bow")}<figcaption data-storyly-slot="caption-2" data-storyly-label="Photo 2: caption">Main character moment</figcaption></figure>
      <figure class="photo-card"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Photo 3" data-storyly-slot="photo-3" data-storyly-label="Photo 3 (ya video)">${art("bow")}<figcaption data-storyly-slot="caption-3" data-storyly-label="Photo 3: caption">Sabse pyaari photo</figcaption></figure>
      <figure class="photo-card"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Photo 4" data-storyly-slot="photo-4" data-storyly-label="Photo 4 (ya video)">${art("bow")}<figcaption data-storyly-slot="caption-4" data-storyly-label="Photo 4: caption">Bina pose ke bhi khoobsurat</figcaption></figure>
      <figure class="photo-card"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Photo 5" data-storyly-slot="photo-5" data-storyly-label="Photo 5 (ya video)">${art("bow")}<figcaption data-storyly-slot="caption-5" data-storyly-label="Photo 5: caption">Rani wala andaaz</figcaption></figure>
      <figure class="photo-card"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Photo 6" data-storyly-slot="photo-6" data-storyly-label="Photo 6 (ya video)">${art("bow")}<figcaption data-storyly-slot="caption-6" data-storyly-label="Photo 6: caption">Forever favourite</figcaption></figure>
    </div>
  </section>

  <!-- A box of chocolates: each one is eaten bite by bite, and has a message inside -->
  <section id="choco" data-storyly-feature="Chocolate box">
    ${scene("choco", [["bar", "left:14px;bottom:18px;width:66px", "sway"], ["strawberry", "right:16px;bottom:22px;width:60px", "bob"]], "drip")}
    ${background("choco", "chocolate box")}
    <div class="head reveal">
      <span class="kicker">Kuch meetha ho jaaye</span>
      <h2 data-storyly-slot="choco-heading" data-storyly-label="Chocolate: heading">Aapke liye chocolates</h2>
      <p class="sub" data-storyly-slot="choco-text" data-storyly-label="Chocolate: text">Jo pasand aaye, us par tap kijiye. Har chocolate ke andar ek pyaari si baat hai</p>
    </div>
    <div class="choco-box reveal">
      <div class="choco-tray">
        ${CHOCOLATES.slice(0, 4).map((c) => c.html).join("")}<div class="choco-middle" aria-hidden="true">${art("bear")}</div>${CHOCOLATES.slice(4).map((c) => c.html).join("")}
      </div>
      <button class="choco-lid" type="button">${art("bow")}<span data-storyly-slot="choco-lid" data-storyly-label="Chocolate: dabbe par likha text">Dabba kholiye</span></button>
    </div>
    <p class="choco-note" role="status"></p>
    <button class="btn quiet choco-more" type="button" hidden>Dabba phir se bhariye</button>
    ${CHOCOLATE_NOTES.map((text, i) => textSetting(`choco-${i + 1}`, `Chocolate ${i + 1}: message`, text)).join("\n    ")}
  </section>

  <!-- A splash of paint that opens full screen: photos made of dots, then her name -->
  <section id="dots" data-storyly-feature="Dots photo">
    ${scene("dots", [["lolly","left:16px;top:12px;width:48px","sway"], ["candy","right:10px;top:30px;width:82px","bob"], ["cup","left:7%;bottom:18px;width:82px","bob"]])}
    ${background("dots", "dots photo")}
    <div class="head reveal">
      <span class="kicker">Jaadu dekhiye</span>
      <h2 data-storyly-slot="dots-heading" data-storyly-label="Dots: heading">Har dot mein aap hain</h2>
      <p class="sub" data-storyly-slot="dots-sub" data-storyly-label="Dots: text">Is paint ke andar kuch chhupa hai. Ek baar chhu kar dekhiye</p>
    </div>
    <button class="splat-open reveal" type="button">
      <canvas aria-hidden="true"></canvas>
      <span data-storyly-slot="dots-button" data-storyly-label="Dots: paint par likha text">Yahan tap kijiye</span>
    </button>
    <div class="dots-photos">
      ${DOT_PICTURES.map((src, i) => dotsPhoto(i + 1, src)).join(" ")}
    </div>
    <div class="splash" role="dialog" aria-modal="true" aria-label="Dots se bani photo" aria-hidden="true">
      <canvas></canvas>
      <p class="splash-wait" role="status">Rang ghol rahe hain…</p>
      <button class="btn quiet splash-next" type="button">Agla dekhiye</button>
      <button class="lb-close splash-close" type="button" aria-label="Band kijiye">×</button>
    </div>
  </section>

  <!-- Reasons -->
  <section id="reasons" data-storyly-feature="Flip cards">
    ${scene("reasons", [["cloud","left:-18px;top:22px;width:126px","drift"], ["star","right:16px;top:22px;width:64px","bob"], ["puff","right:-30px;bottom:18px;width:150px","drift"]])}
    ${background("reasons", "flip cards")}
    <div class="head reveal">
      <span class="kicker">Har card par tap kijiye</span>
      <h2 data-storyly-slot="reasons-heading" data-storyly-label="Reasons: heading">Kyun aap meri Precious Girl hain</h2>
    </div>
    <div class="reasons">
      <div class="flip reveal"><div class="inner"><div class="face front">${art("star")}<span class="num">01</span><h3 data-storyly-slot="r1-front" data-storyly-label="Reason 1: front">Aapki smile</h3><span class="tap">Palat kar dekhiye</span></div><div class="face back" data-storyly-slot="r1-back" data-storyly-label="Reason 1: back">Aapki ek smile se mera poora din ban jaata hai. Kisi filter ki zaroorat hi nahi.</div></div></div>
      <div class="flip reveal d1"><div class="inner"><div class="face front">${art("daisy")}<span class="num">02</span><h3 data-storyly-slot="r2-front" data-storyly-label="Reason 2: front">Aapki sachchai</h3><span class="tap">Palat kar dekhiye</span></div><div class="face back" data-storyly-slot="r2-back" data-storyly-label="Reason 2: back">Aap dil ki baat sach-sach kehti hain. Main iski bahut izzat karta hoon.</div></div></div>
      <div class="flip reveal d2"><div class="inner"><div class="face front">${art("cup")}<span class="num">03</span><h3 data-storyly-slot="r3-front" data-storyly-label="Reason 3: front">Aapki baatein</h3><span class="tap">Palat kar dekhiye</span></div><div class="face back" data-storyly-slot="r3-back" data-storyly-label="Reason 3: back">Ghanton baat karke bhi lagta hai ki abhi toh shuru hi kiya tha.</div></div></div>
      <div class="flip reveal"><div class="inner"><div class="face front">${art("bunny")}<span class="num">04</span><h3 data-storyly-slot="r4-front" data-storyly-label="Reason 4: front">Aapki care</h3><span class="tap">Palat kar dekhiye</span></div><div class="face back" data-storyly-slot="r4-back" data-storyly-label="Reason 4: back">Aap bina kahe bhi sab samajh jaati hain. Is apnepan ke liye shukriya.</div></div></div>
      <div class="flip reveal d1"><div class="inner"><div class="face front">${art("bar")}<span class="num">05</span><h3 data-storyly-slot="r5-front" data-storyly-label="Reason 5: front">Aapki himmat</h3><span class="tap">Palat kar dekhiye</span></div><div class="face back" data-storyly-slot="r5-back" data-storyly-label="Reason 5: back">Aap har mushkil ka saamna himmat se karti hain. Mujhe aap par garv hai.</div></div></div>
      <div class="flip reveal d2"><div class="inner"><div class="face front">${art("teddy")}<span class="num">06</span><h3 data-storyly-slot="r6-front" data-storyly-label="Reason 6: front">Bas aap</h3><span class="tap">Palat kar dekhiye</span></div><div class="face back" data-storyly-slot="r6-back" data-storyly-label="Reason 6: back">Kyunki aap, aap hain. Aur aap jaisa koi aur ho hi nahi sakta.</div></div></div>
    </div>
  </section>

  <!-- Timeline -->
  <section id="moments" data-storyly-feature="Yaadon ki gali">
    ${scene("moments", [["strawberry","left:14px;top:20px;width:60px","bob"], ["cup","right:12px;top:22px;width:74px","sway"], ["teddy","left:6%;bottom:8px;width:88px","bob"]])}
    ${background("moments", "yaadon ki gali")}
    <div class="head reveal">
      <span class="kicker">Yaadon ki gali</span>
      <h2 data-storyly-slot="moments-heading" data-storyly-label="Moments: heading">Kuch pal jo hamesha yaad rahenge</h2>
    </div>
    <div class="memories">
      <article class="memory"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Moment 1" data-storyly-slot="m1-photo" data-storyly-label="Moment 1: photo ya video"><span class="memory-no" aria-hidden="true">01</span>${art("strawberry")}<div><span class="when" data-storyly-slot="m1-date" data-storyly-label="Moment 1: date">Woh din</span><h3 data-storyly-slot="m1-title" data-storyly-label="Moment 1: title">Pehli baat</h3><p data-storyly-slot="m1-text" data-storyly-label="Moment 1: text">Ek normal si baat se shuru hua tha sab, aur aaj aap meri sabse special insaan hain.</p></div></article>
      <article class="memory"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Moment 2" data-storyly-slot="m2-photo" data-storyly-label="Moment 2: photo ya video"><span class="memory-no" aria-hidden="true">02</span>${art("icecream")}<div><span class="when" data-storyly-slot="m2-date" data-storyly-label="Moment 2: date">Woh shaam</span><h3 data-storyly-slot="m2-title" data-storyly-label="Moment 2: title">Sabse yaadgaar din</h3><p data-storyly-slot="m2-text" data-storyly-label="Moment 2: text">Woh din jab hum itna hase ki pet dukhne laga. Aaj bhi yaad karke smile aa jaati hai.</p></div></article>
      <article class="memory"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="Moment 3" data-storyly-slot="m3-photo" data-storyly-label="Moment 3: photo ya video"><span class="memory-no" aria-hidden="true">03</span>${art("teddy")}<div><span class="when" data-storyly-slot="m3-date" data-storyly-label="Moment 3: date">Aaj</span><h3 data-storyly-slot="m3-title" data-storyly-label="Moment 3: title">Aapka din</h3><p data-storyly-slot="m3-text" data-storyly-label="Moment 3: text">Aur aaj ka din sirf aapka hai. Aaj sab kuch aapki marzi se hoga.</p></div></article>
    </div>
  </section>

  <!-- Video -->
  <section id="video" class="video-sec" data-storyly-feature="Video">
    ${scene("video", [["star","left:14px;top:22px;width:62px","bob"], ["cloud","right:-14px;top:24px;width:120px","drift"]])}
    ${background("video", "video")}
    <div class="head reveal">
      <span class="kicker">Ek chhota sa video</span>
      <h2 data-storyly-slot="video-heading" data-storyly-label="Video: heading">Sirf aapke liye banaya hai</h2>
    </div>
    <div class="video-frame reveal"><img src="${PHOTO_SPOT}" data-storyly-media="" alt="" data-storyly-slot="main-video" data-storyly-label="Video: awaaz ke saath chalega"></div>
    <p class="setup">Video upload hone tak ye section live page par nahi dikhega.</p>
  </section>

  <!-- Balloons with a message inside each -->
  <section id="balloons" data-storyly-feature="Gubbare">
    ${scene("balloons", [["cloud", "left:-18px;top:30px;width:130px", "drift"], ["puff", "right:-40px;top:70px;width:150px", "drift"], ["puff", "left:-40px;bottom:20px;width:170px", "drift"], ["cloud", "right:-20px;bottom:24px;width:140px", "drift"]])}
    ${background("balloons", "gubbare")}
    <div class="head reveal">
      <span class="kicker">Har gubbare mein ek dua</span>
      <h2 data-storyly-slot="pops-heading" data-storyly-label="Gubbare: heading">Gubbare phodiye</h2>
      <p class="sub" data-storyly-slot="pops-text" data-storyly-label="Gubbare: text">Kisi bhi gubbare ko chhuiye aur andar ki dua padhiye</p>
    </div>
    <div class="pops">
      ${BALLOON_HUES.map((hue, i) => `<button class="pop" type="button" style="--i:${i};--hue:${hue}deg" aria-label="Gubbara ${i + 1} phodiye">${art("balloon")}</button>`).join("")}
      ${BALLOON_NOTES.map((text, i) => textSetting(`pop-${i + 1}`, `Gubbara ${i + 1}: dua`, text)).join("\n      ")}
    </div>
  </section>

  <!-- Cake -->
  <section id="cake" class="cake-sec" data-storyly-feature="Cake">
    ${scene("cake", [["lolly", "left:12px;bottom:20px;width:54px", "sway"], ["cupcake", "right:14px;bottom:24px;width:84px", "bob"]], "bunting")}
    ${background("cake", "cake")}
    <div class="head reveal">
      <span class="kicker">Cake time</span>
      <h2 data-storyly-slot="cake-heading" data-storyly-label="Cake: heading">Candles bujhaiye, wish maangiye</h2>
      <p class="sub" data-storyly-slot="cake-sub" data-storyly-label="Cake: subheading">Aankhein band kijiye, wish sochiye, aur phoonk maar kar candles bujhaiye</p>
    </div>
    <div class="cake reveal" aria-label="Birthday cake">
      <div class="cake-flat" aria-hidden="true"><i class="stand"></i><i class="layer low"></i><i class="layer high"></i></div>
      <div class="candles">
        <button class="candle" type="button" aria-label="Candle 1"><span class="flame"></span><span class="smoke"></span></button>
        <button class="candle" type="button" aria-label="Candle 2"><span class="flame"></span><span class="smoke"></span></button>
        <button class="candle" type="button" aria-label="Candle 3"><span class="flame"></span><span class="smoke"></span></button>
      </div>
    </div>
    <div class="cake-actions">
      <button class="btn mic" type="button" data-storyly-slot="mic-button" data-storyly-label="Cake: mic button">Mic mein phoonk maariye</button>
      <button class="btn quiet no-js-hide blow" type="button">Bina mic ke bujhaiye</button>
    </div>
    ${setting("cake-flavour", "Cake: flavour", "strawberry", "choice", "vanilla=Vanilla|chocolate=Chocolate|strawberry=Strawberry aur chocolate|red-velvet=Red velvet")}
    ${setting("candle-count", "Cake: kitni candles", "3", "choice", "1=1|2=2|3=3|4=4|5=5|6=6|7=7")}
    <p class="mic-note" role="status">Mic sirf phoonk pehchaanta hai. Awaaz record nahi hoti.</p>
    <p class="wish" data-storyly-slot="cake-wish" data-storyly-label="Cake: message after candles">Aapne jo bhi maanga hai, use poora karne ki main dil se koshish karunga</p>
  </section>

  <!-- Scratch card -->
  <section id="gift" data-storyly-feature="Scratch cards">
    ${scene("gift", [["gift","left:12px;top:18px;width:76px","bob"], ["macaron","right:12px;top:34px;width:74px","sway"], ["bunny","left:7%;bottom:-18px;width:88px","sway"]])}
    ${background("gift", "scratch card")}
    <div class="head reveal">
      <span class="kicker">Aapka gift</span>
      <h2 data-storyly-slot="gift-heading" data-storyly-label="Scratch card: heading">Scratch kijiye aur dekhiye</h2>
      <p class="sub">Ungli se dheere se scratch kijiye</p>
    </div>
    <div class="scratch-row">
      ${scratchCard(1, "heart", "Ek special dinner treat")}
      ${scratchCard(2, "teddy", "Unlimited golgappe")}
      ${scratchCard(3, "cloud", "Ek din sirf aapka hukum")}
    </div>
  </section>

  <!-- Coupons -->
  <section id="coupons" data-storyly-feature="Coupons">
    ${scene("coupons", [["icecream","left:20px;top:14px;width:52px","sway"], ["cherry","right:14px;top:18px;width:68px","bob"], ["donut","left:8%;bottom:26px;width:76px","bob"]])}
    ${background("coupons", "coupons")}
    <div class="head reveal">
      <span class="kicker">No expiry date</span>
      <h2 data-storyly-slot="coupons-heading" data-storyly-label="Coupons: heading">Birthday Coupons</h2>
      <p class="sub" data-storyly-slot="coupons-sub" data-storyly-label="Coupons: subheading">Jab aapka mann ho, redeem kar lijiyega. Aapka hukum sar aankhon par</p>
    </div>
    <div class="coupons">
      <div class="ticket reveal"><div class="t-main"><small>Coupon 01</small><h3 data-storyly-slot="c1-title" data-storyly-label="Coupon 1: title">Ek Pyaara Sa Hug</h3><p data-storyly-slot="c1-text" data-storyly-label="Coupon 1: text">Sirf tab, jab aapka mann ho.</p></div><div class="t-stub">${art("teddy")}<button class="redeem" type="button">Redeem</button></div><span class="stamp">Redeemed</span></div>
      <div class="ticket reveal d1"><div class="t-main"><small>Coupon 02</small><h3 data-storyly-slot="c2-title" data-storyly-label="Coupon 2: title">Dil Ki Baat Ka Pass</h3><p data-storyly-slot="c2-text" data-storyly-label="Coupon 2: text">Aap jo kehna chahein, kahiye. Main beech mein toke bina poori baat sunoonga.</p></div><div class="t-stub">${art("heart")}<button class="redeem" type="button">Redeem</button></div><span class="stamp">Redeemed</span></div>
      <div class="ticket reveal"><div class="t-main"><small>Coupon 03</small><h3 data-storyly-slot="c3-title" data-storyly-label="Coupon 3: title">Shopping Bag Duty</h3><p data-storyly-slot="c3-text" data-storyly-label="Coupon 3: text">Aap aaram se shopping kijiye, saare bags main uthaunga.</p></div><div class="t-stub">${art("gift")}<button class="redeem" type="button">Redeem</button></div><span class="stamp">Redeemed</span></div>
      <div class="ticket reveal d1"><div class="t-main"><small>Coupon 04</small><h3 data-storyly-slot="c4-title" data-storyly-label="Coupon 4: title">Ek Din, Aapki Marzi</h3><p data-storyly-slot="c4-text" data-storyly-label="Coupon 4: text">Poora din aapka plan, aapki playlist, aapki pasand ka khaana.</p></div><div class="t-stub">${art("cupcake")}<button class="redeem" type="button">Redeem</button></div><span class="stamp">Redeemed</span></div>
    </div>
  </section>

  <!-- Letters to open at the right moment -->
  <section id="openwhen" data-storyly-feature="Jab tab kholiye">
    ${scene("openwhen", [["heart","left:18px;top:30px;width:56px","bob"], ["bow","right:12px;top:30px;width:88px","sway"], ["daisy","right:7%;bottom:24px;width:70px","spin"]])}
    ${background("openwhen", "Jab tab kholiye")}
    <div class="head reveal">
      <span class="kicker">Aaj ke baad bhi</span>
      <h2 data-storyly-slot="when-heading" data-storyly-label="Jab tab: heading">Jab zaroorat ho, tab kholiyega</h2>
      <p class="sub" data-storyly-slot="when-sub" data-storyly-label="Jab tab: text">Har mood ke liye ek chitthi. Jab mann ho, tab padhiyega</p>
    </div>
    <div class="when-row">
      ${whenLetter(1, "Jab mood kharab ho", "Aap jo bhi mehsoos kar rahi hain, woh bilkul sahi hai. Ek lambi saans lijiye. Agar baat karne ka mann ho, toh main dhyaan se sunne ke liye hamesha hoon.")}
      ${whenLetter(2, "Jab meri yaad aaye", "Main bhi aapko bahut yaad karta hoon. Jab bhi aapka mann ho, mujhse baat kar lijiyega. Mujhe bahut khushi hogi.")}
      ${whenLetter(3, "Jab aap mujhse naraaz hon", "Aapki naraazgi ki main izzat karta hoon. Meri jis baat se aapko takleef hui, uske liye mujhe maaf kijiye. Aap jitna waqt chahein, lijiye. Jab aap baat karna chahein, main pehle aapki poori baat sunoonga.")}
      ${whenLetter(4, "Jab khud par doubt ho", "Aap bahut strong hain. Aap apne baare mein jitna sochti hain, usse kahin zyada hain. Mujhe aap par poora bharosa hai.")}
    </div>
  </section>

  <!-- Letter -->
  <section id="letter" class="letter" data-storyly-feature="Chitthi">
    ${scene("letter", [["bow","left:10px;top:30px;width:84px","sway"], ["strawberry","right:16px;top:20px;width:58px","bob"], ["bear","right:8%;bottom:-30px;width:104px","bob"]])}
    ${background("letter", "chitthi")}
    <div class="head reveal">
      <span class="kicker">Ek chitthi</span>
      <h2 data-storyly-slot="letter-heading" data-storyly-label="Letter: heading">Aapke naam</h2>
    </div>
    <div class="envelope reveal" role="button" tabindex="0" aria-label="Letter kholiye">
      <div class="env-back"></div><div class="env-front"></div><div class="env-flap"></div><div class="seal" data-storyly-slot="seal" data-storyly-label="Chitthi: seal par akshar">M</div>
    </div>
    <p class="env-hint">Tap karke kholiye</p>
    <div class="paper">
      <p class="dear"><span data-storyly-slot="letter-dear" data-storyly-label="Letter: naam se pehle">Dear</span> <span data-storyly-recipient="">Maalkin</span>,</p>
      <p data-storyly-slot="letter-1" data-storyly-label="Letter: paragraph 1">Aaj ka din bahut special hai, kyunki aaj ke din aap is duniya mein aayin, aur aapne meri duniya ko itna khoobsurat bana diya. Aapke pyaar, aapki samajh aur aapke sabr ke liye dil se shukriya.</p>
      <p data-storyly-slot="letter-2" data-storyly-label="Letter: paragraph 2">Hamare beech jo hua, usme meri wajah se aapko takleef hui. Iske liye main aapse dil se maafi maangta hoon. Main aapki baat dhyaan se sunne, aapki izzat karne aur apni galti sudharne ki poori koshish karunga.</p>
      <p data-storyly-slot="letter-3" data-storyly-label="Letter: paragraph 3">Happy Birthday, meri Precious Girl. Dua hai ki yeh saal aapke saare sapne poore kare, aur aap hamesha khush rahein.</p>
      <p class="sign" data-storyly-slot="letter-sign" data-storyly-label="Letter: sign-off">— Hamesha aapka, [Your Name]</p>
    </div>
  </section>

  <!-- A live sky that changes to what she feels. The camera belongs to the website around the page -->
  <section id="mausam" data-storyly-feature="Dil ka mausam">
    ${scene("mausam", [["cloud", "left:-24px;top:24px;width:140px", "drift"], ["rainbow", "right:-40px;top:18px;width:160px"]])}
    <div class="head reveal">
      <span class="kicker">Abhi, is pal</span>
      <h2 data-storyly-slot="sky-heading" data-storyly-label="Mausam: heading">Aaj aapke dil ka mausam kaisa hai?</h2>
      <p class="sub" data-storyly-slot="sky-text" data-storyly-label="Mausam: text">Jo sach mein mehsoos ho, wahi chuniye. Koi bhi jawab galat nahi hai.</p>
    </div>
    <div class="sky-window reveal">
      <p class="sky-words" role="status" data-storyly-slot="sky-start" data-storyly-label="Mausam: chunne se pehle">Neeche se chuniye, aur aasmaan badalte dekhiye</p>
    </div>
    <div class="sky-choices" role="group" aria-label="Dil ka mausam">
      <button type="button" data-sky="sun"><span data-storyly-slot="sky-name-sun" data-storyly-label="Mausam Khush: button">Khush</span></button> <button type="button" data-sky="clouds"><span data-storyly-slot="sky-name-clouds" data-storyly-label="Mausam Uljhan: button">Uljhan</span></button> <button type="button" data-sky="rain"><span data-storyly-slot="sky-name-rain" data-storyly-label="Mausam Udaas: button">Udaas</span></button> <button type="button" data-sky="storm"><span data-storyly-slot="sky-name-storm" data-storyly-label="Mausam Naraaz: button">Naraaz</span></button> <button type="button" data-sky="moon"><span data-storyly-slot="sky-name-moon" data-storyly-label="Mausam Sukoon: button">Sukoon</span></button>
    </div>
    ${textSetting("sky-sun", "Mausam Khush: message", "Aapki khushi dekhkar mera din bhi khil jaata hai.")}
    ${textSetting("sky-clouds", "Mausam Uljhan: message", "Koi jaldi nahi hai. Aap aaram se sochiye, main yahin hoon.")}
    ${textSetting("sky-rain", "Mausam Udaas: message", "Aapka udaas hona bhi theek hai. Jab mann ho, mujhse baat kar sakti hain.")}
    ${textSetting("sky-storm", "Mausam Naraaz: message", "Aapki naraazgi ki main izzat karta hoon. Jab aap chahein, main poori baat sunoonga.")}
    ${textSetting("sky-moon", "Mausam Sukoon: message", "Dua hai ki yeh sukoon hamesha aapke saath rahe.")}
    <div class="booth-row no-js-hide">
      <button class="btn booth-open" type="button" data-storyly-slot="booth-button" data-storyly-label="Camera: button">Is mood mein live photo lijiye</button>
      <p class="booth-note">Camera sirf aapki ijaazat se khulega. Photo aapke bheje bina kahin nahi jaayegi.</p>
    </div>
  </section>

  <!-- Her reply, emailed to the page's owner after she has checked it. Removed from pages that have no email set. -->
  <section id="wish" data-storyly-wish="" data-storyly-feature="Jawab email">
    ${scene("wish", [["cup","left:12px;top:22px;width:76px","bob"], ["heart","right:18px;top:32px;width:54px","bob"], ["candy","right:8%;bottom:28px;width:84px","sway"]])}
    ${background("wish", "jawab")}
    <div class="head reveal">
      <h2 data-storyly-slot="wish-heading" data-storyly-label="Jawab: heading">Aap jo kehna chahein</h2>
      <p class="sub" data-storyly-slot="wish-sub" data-storyly-label="Jawab: text">Jitna mann ho, utna hi likhiye. Main poore dhyaan se padhunga.</p>
    </div>
    <form class="wish-form">
      <label for="reply-feel" data-storyly-slot="reply-q1" data-storyly-label="Jawab: pehla sawaal">Aap mujhse kya kehna chahti hain?</label>
      <textarea id="reply-feel" maxlength="1000"></textarea>
      <label for="reply-better" data-storyly-slot="reply-q2" data-storyly-label="Jawab: doosra sawaal">Kis baat se aapko achha lagega?</label>
      <textarea id="reply-better" maxlength="1000"></textarea>
      <label for="wish-text" data-storyly-slot="wish-label" data-storyly-label="Jawab: wish ka sawaal">Aapki birthday wish</label>
      <textarea id="wish-text" maxlength="1000"></textarea>
      <button class="btn quiet reply-photo no-js-hide" type="button">Apni live photo jodiye</button>
      <p class="reply-extra" aria-live="polite"></p>
      <button class="btn" type="submit" data-storyly-slot="wish-button" data-storyly-label="Jawab: button">Dekhiye aur bhejiye</button>
      <p class="small" data-storyly-slot="wish-privacy" data-storyly-label="Jawab: email ki jaankari">Bhejne se pehle aapko sab kuch dikhega: yeh jawab, mausam, coupons, tohfe, chocolates, teddy ke hug, chhupe dil aur photo. Jo na bhejna ho, use hata sakti hain. Bheja hua jawab sirf mujhe email par milega.</p>
      <p class="hand" data-storyly-slot="wish-thanks" data-storyly-label="Jawab: bhejne ke baad" style="text-align:center">Aapka jawab mujh tak pahunch gaya. Dil se shukriya.</p>
      <p role="status"></p>
    </form>
  </section>

  <!-- Finale -->
  <section class="finale" id="finale" data-storyly-feature="Finale">
    ${scene("finale", [["balloon", "left:5%;top:9%;width:76px", "bob"], ["balloon", "right:5%;top:13%;width:66px;filter:hue-rotate(-90deg)", "sway"]])}
    ${background("finale", "finale")}
    <span class="kicker reveal">Ek baar aur…</span>
    <p class="big reveal d1"><span data-storyly-slot="finale-heading" data-storyly-label="Finale: naam se pehle">Happy Birthday,</span> <span data-storyly-recipient="">Maalkin</span></p>
    <p class="line reveal d2" data-storyly-slot="finale-text" data-storyly-label="Finale: message">Aap jaisa koi nahi. Aap hamesha khush rahiye aur aise hi chamakti rahiye</p>
    <button class="btn reveal d3 again no-js-hide" type="button" data-storyly-slot="finale-button" data-storyly-label="Finale: button">Phir se celebrate kijiye</button>
  </section>
  <div data-storyly-feature="5 chhupe dil">
    ${textSetting("secret-1", "Chhupa dil 1: note", "Aap mere liye bahut khaas hain, aaj bhi aur hamesha.")}
    ${textSetting("secret-2", "Chhupa dil 2: note", "Aapki awaaz sunte hi poore din ki thakaan chali jaati hai.")}
    ${textSetting("secret-3", "Chhupa dil 3: note", "Mujhe apni galti ka afsos hai. Dil se sorry.")}
    ${textSetting("secret-4", "Chhupa dil 4: note", "Aapki khushi aur aapka sukoon mere liye bahut maayne rakhte hain.")}
    ${textSetting("secret-5", "Chhupa dil 5: note", "Aap jaisi hain, waise hi bahut anmol hain.")}
    ${textSetting("treasure-title", "Khazana: title", "Ek wish, sirf aapki")}
    ${textSetting("treasure-text", "Khazana: message", "Aap jo chahein, mujhse keh sakti hain. Main use poora karne ki poori koshish karunga.")}
  </div>
  <div data-storyly-group="Gaana aur fonts">
    <p class="setup">Gaana: <span id="song" data-storyly-input="song" data-storyly-rebuild="" data-storyly-slot="song-link" data-storyly-label="Gaana">${SONG}</span></p>
    ${fontSetting("font-display", "Font: headings", "Baloo 2")}
    ${fontSetting("font-script", "Font: naam", "Pacifico")}
    ${fontSetting("font-hand", "Font: chitthi aur captions", "Kalam")}
    ${fontSetting("font-body", "Font: baaki text", "Quicksand")}
  </div>
  <footer><p data-storyly-slot="footer" data-storyly-label="Footer">Dher saare pyaar se banaya — sirf meri Maalkin ke liye</p></footer>

  <button type="button" class="music" data-storyly-music="" aria-label="Gaana chalaiye ya rokiye"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sl-off">Gaana chalaiye</span><span class="sl-on">Pause</span></button>
  <div class="lb" role="dialog" aria-label="Photo ya video" aria-hidden="true"><img alt=""><video playsinline controls hidden></video><button class="lb-close" type="button" aria-label="Band kijiye">×</button></div>
  <svg class="defs" aria-hidden="true">${SHAPE_DEFS}<clipPath id="scallop" clipPathUnits="objectBoundingBox"><path d="${SCALLOP}"/></clipPath></svg>

<script>
(function () {
  var d = document;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $$(sel, root) { return [].slice.call((root || d).querySelectorAll(sel)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function shown(el) { return el.getClientRects().length > 0; }
  // Each part of the page runs on its own: deleting, hiding or breaking one never stops the others
  function feature(selector, run) {
    var el = d.querySelector(selector);
    if (!el) return;
    try { run(el); } catch (err) { console.error("[page] " + selector, err); }
  }

  /**
   * A full-page view with everything a dialog needs: it locks the page behind it, keeps the keyboard inside,
   * closes on Escape, and gives focus back to what opened it.
   */
  function dialog(view, first, onClose) {
    var opener = null;
    view.setAttribute("role", "dialog");
    view.setAttribute("aria-modal", "true");
    view.setAttribute("aria-hidden", "true");
    function close() {
      if (!view.classList.contains("show")) return;
      view.classList.remove("show");
      view.setAttribute("aria-hidden", "true");
      d.documentElement.classList.remove("locked");
      if (onClose) onClose();
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    }
    view.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      if (e.key !== "Tab") return;
      var stops = $$("button, a[href], video[controls]", view).filter(shown), at = stops.indexOf(d.activeElement);
      e.preventDefault();
      if (stops.length) stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    });
    return {
      close: close,
      open: function (from) {
        opener = from || d.activeElement;
        view.classList.add("show");
        view.setAttribute("aria-hidden", "false");
        d.documentElement.classList.add("locked");
        first.focus({ preventScroll: true });
      },
    };
  }

  // ---------- Particle effects: confetti, fireworks, floating emojis ----------
  var fx = d.getElementById("fx"), ctx = fx.getContext("2d"), parts = [], W = 0, H = 0, running = false;
  var dpr = Math.min(window.devicePixelRatio || 1, 2), fxDpr = Math.min(dpr, 1.5);
  var COLORS = ["#cf6d90", "#dfa3b7", "#deb964", "#a594cc", "#86bba2", "#87add0", "#dba088"];
  function size() { W = innerWidth; H = innerHeight; fx.width = W * fxDpr; fx.height = H * fxDpr; ctx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0); }
  size();
  addEventListener("resize", size);
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life--; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.life <= 0 || p.y > H + 50) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life / p.fade);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.k === "c") { ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      else if (p.k === "s") { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 6.283); ctx.fill(); }
      else if (p.k === "h") {
        ctx.scale(p.s / 16, p.s / 16); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.moveTo(0, 15);
        ctx.bezierCurveTo(-26, -2, -15, -22, 0, -9); ctx.bezierCurveTo(15, -22, 26, -2, 0, 15);
        ctx.fill();
      }
      else {
        // A rose petal: turning as it falls, darker at its base
        var sway = Math.sin(p.life / 26 + p.phase);
        if (p.falling) p.x += sway * 0.7;
        ctx.scale(0.35 + Math.abs(sway) * 0.65, 1);
        var shade = ctx.createLinearGradient(0, -p.s, 0, p.s);
        shade.addColorStop(0, "#f0cfd9"); shade.addColorStop(0.6, "#dda0b4"); shade.addColorStop(1, "#c27391");
        ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(0, p.s);
        ctx.bezierCurveTo(-p.s * 1.2, p.s * 0.2, -p.s * 0.8, -p.s, -p.s * 0.1, -p.s * 0.8);
        ctx.bezierCurveTo(p.s * 0.8, -p.s * 1.1, p.s * 1.1, p.s * 0.2, 0, p.s);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(frame); else { running = false; ctx.clearRect(0, 0, W, H); }
  }
  function add(p) { if (parts.length > 900) return; parts.push(p); if (!running) { running = true; requestAnimationFrame(frame); } }
  function confetti(x, y, n) {
    n = reduce ? Math.min(n, 24) : n;
    for (var i = 0; i < n; i++) {
      var a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), sp = rnd(5, 14);
      add({ k: "c", x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.28, drag: 0.982, rot: rnd(0, 6), vr: rnd(-0.3, 0.3), s: rnd(7, 13), c: pick(COLORS), life: rnd(130, 210), fade: 40 });
    }
  }
  function rain(n) {
    n = reduce ? Math.min(n, 30) : n;
    for (var i = 0; i < n; i++) add({ k: "c", x: rnd(0, W), y: rnd(-H * 0.7, -10), vx: rnd(-1, 1), vy: rnd(2, 5), g: 0.04, drag: 0.995, rot: rnd(0, 6), vr: rnd(-0.2, 0.2), s: rnd(7, 12), c: pick(COLORS), life: rnd(280, 400), fade: 60 });
  }
  function firework(x, y) {
    var c = pick(COLORS), n = reduce ? 14 : 54;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.283, sp = rnd(2.5, 6.5);
      add({ k: "s", x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.06, drag: 0.968, rot: 0, vr: 0, s: rnd(1.6, 3), c: Math.random() < 0.3 ? "#deb964" : c, life: rnd(60, 95), fade: 45 });
    }
  }
  function show(n) { for (var i = 0; i < n; i++) setTimeout(function () { firework(rnd(W * 0.15, W * 0.85), rnd(H * 0.12, H * 0.45)); }, i * 380); }
  function petal(x, y, vx, vy, falling) {
    add({ k: "p", x: x, y: y, vx: vx, vy: vy, falling: falling, phase: rnd(0, 6), g: falling ? 0.004 : 0.05, drag: 0.995, rot: rnd(0, 6), vr: rnd(-0.015, 0.015), s: rnd(7, 13), life: falling ? 1100 : rnd(110, 170), fade: 50 });
  }
  function petals(x, y, n) { for (var i = 0; i < n; i++) petal(x, y, rnd(-2.6, 2.6), rnd(-4.5, -1), false); }
  function hearts(x, y, n) {
    for (var i = 0; i < (reduce ? Math.min(n, 5) : n); i++) add({ k: "h", x: x + rnd(-26, 26), y: y + rnd(-18, 18), vx: rnd(-2.4, 2.4), vy: rnd(-5.5, -2), g: 0.02, drag: 0.975, rot: rnd(-0.4, 0.4), vr: rnd(-0.02, 0.02), s: rnd(8, 17), c: pick(["#cf6d90", "#d98fa9", "#e6b5c4", "#b9527a", "#ab9bd1"]), life: rnd(70, 115), fade: 45 });
  }
  // A few petals keep falling in the opening and closing sections
  if (!reduce) setInterval(function () {
    if (!d.hidden && d.querySelector(".hero.on, .finale.on") && parts.length < 12) petal(rnd(0, W), -20, rnd(-0.3, 0.3), rnd(0.8, 1.5), true);
  }, 900);
  function centerOf(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  // Sparkle trail with a mouse, little hearts on a tap
  if (!reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var last = 0;
    addEventListener("pointermove", function (e) {
      var now = Date.now(); if (now - last < 28) return; last = now;
      add({ k: "s", x: e.clientX, y: e.clientY, vx: rnd(-0.6, 0.6), vy: rnd(-0.6, 0.6), g: 0.03, drag: 0.98, rot: 0, vr: 0, s: rnd(1, 2.4), c: pick(COLORS), life: 40, fade: 40 });
    });
  }
  d.addEventListener("pointerdown", function (e) {
    if (e.target.closest("button, a, canvas, [role=button], [role=dialog], .splash, .cake, .flip, .envelope, .photo-card, .lb, .gate, iframe")) return;
    hearts(e.clientX, e.clientY, 5);
  });

  // ---------- Photos that are really videos ----------
  // iPhone .mov files do not play everywhere; Cloudinary serves the same video as .mp4
  function playable(url) { return url.indexOf("res.cloudinary.com") > -1 ? url.replace(/[.]mov(?=$|[?#])/i, ".mp4") : url; }
  function load(v) { if (!v.getAttribute("src")) v.src = v.dataset.src; }
  function wake(v) { load(v); if (!v.controls) { var started = v.play(); if (started) started.catch(function () {}); } }
  $$("img[data-storyly-video-src]").forEach(function (img) {
    var v = d.createElement("video"), main = !!img.closest(".video-frame");
    [].forEach.call(img.attributes, function (a) { if (a.name !== "src" && a.name !== "alt") v.setAttribute(a.name, a.value); });
    v.dataset.src = playable(img.getAttribute("data-storyly-video-src"));
    if (!/^data:/.test(img.getAttribute("src"))) v.poster = img.src;
    v.setAttribute("playsinline", "");
    v.preload = main ? "metadata" : "auto";
    if (main) v.controls = true;
    else { v.muted = true; v.defaultMuted = true; v.loop = true; }
    img.replaceWith(v);
  });
  var mainVideo = d.querySelector(".video-frame video");
  if (!mainVideo && d.getElementById("video")) d.getElementById("video").remove();

  feature(".portrait", function (portrait) {
    var picture = portrait.querySelector("img, video"), empty = !picture || (picture.tagName === "IMG" && /^data:/.test(picture.getAttribute("src")));
    if (empty) portrait.remove(); else portrait.parentNode.classList.add("with-portrait");
  });

  // Once some photos are added, hide the spots that are still empty
  [".photo-card", ".memory"].forEach(function (sel) {
    var empty = $$(sel + " img:not(.art)").filter(function (i) { return /^data:/.test(i.getAttribute("src")); });
    if (empty.length < $$(sel).length) empty.forEach(function (i) { (sel === ".photo-card" ? i.closest(sel) : i).remove(); });
  });

  // Videos inside the page play only while they can be seen
  var watching = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) wake(e.target); else e.target.pause(); });
  }, { threshold: 0.1 });
  $$("video[data-src]").forEach(function (v) { if (!v.closest(".bg")) watching.observe(v); });

  // Backgrounds: the section in the middle of the screen shows its own, and the next one loads early
  var scenes = $$(".bg").map(function (b) { return b.parentNode; }), current = null, queued = false;
  function updateScene() {
    queued = false;
    var next = null;
    scenes.forEach(function (s) { if (shown(s) && s.getBoundingClientRect().top <= innerHeight / 2) next = s; });
    if (!next || next === current) return;
    current = next;
    scenes.forEach(function (s, i) {
      var v = s.querySelector(".bg video");
      s.classList.toggle("on", s === next);
      if (!v) return;
      if (s === next) wake(v); else v.pause();
      if (scenes[i - 1] === next) load(v);
    });
  }
  addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(updateScene); } }, { passive: true });
  addEventListener("resize", updateScene);
  updateScene();

  // Each word of a ticker goes on its own tag, with a sweet after it
  $$(".track > span").forEach(function (line, row) {
    var parts = line.textContent.split(/[✦✨•|]+/).map(function (s) { return s.trim(); }).filter(Boolean), sweets = row ? ["choco-0", "strawberry", "choco-6", "cup", "choco-3", "bar"] : ["teddy", "cupcake", "bow", "donut", "bunny", "heart"];
    if (!parts.length) return;
    line.textContent = "";
    parts.forEach(function (words, i) {
      var chip = d.createElement("b"), sweet = d.createElement("img");
      chip.className = "chip"; chip.textContent = words;
      sweet.className = "art"; sweet.alt = ""; sweet.src = "/cute/" + sweets[i % sweets.length] + ".webp?v=${PICTURE_VERSION}";
      line.appendChild(chip); line.appendChild(sweet);
    });
  });
  // Repeat each ticker line so it loops without a gap
  $$(".track").forEach(function (track) {
    var line = track.querySelector("span");
    for (var i = 0; line && i < 3; i++) track.appendChild(line.cloneNode(true));
  });

  // ---------- Fonts chosen in the form ----------
  [["font-display", "--display", "serif"], ["font-script", "--script", "cursive"], ["font-hand", "--hand", "cursive"], ["font-body", "--body", "sans-serif"]].forEach(function (f) {
    var el = d.getElementById(f[0]), family = el && el.textContent.trim();
    if (!family || family === el.getAttribute("data-loaded") || !/^[A-Za-z0-9 ]{2,40}$/.test(family)) return;
    // This older address ignores weights a font does not have, instead of failing
    fontsAdded.push(addFont("https://fonts.googleapis.com/css?family=" + family.replace(/ /g, "+") + ":400,500,600,700&display=swap"));
    d.documentElement.style.setProperty(f[1], '"' + family + '", ' + f[2]);
  });

  // Names shrink to fit the screen instead of breaking in the middle of a word
  function fitNames() {
    $$(".name, .gate-title, .finale .big").forEach(function (el) {
      el.style.fontSize = "";
      var size = parseFloat(getComputedStyle(el).fontSize), smallest = 26;
      while (size > smallest && el.scrollWidth > el.clientWidth) el.style.fontSize = (size -= 2) + "px";
    });
  }
  fitNames();
  if (d.fonts) { d.fonts.ready.then(fitNames); d.fonts.addEventListener("loadingdone", fitNames); }
  addEventListener("resize", fitNames);

  // ---------- Song: "https://…/song.mp3#t=12,45&v=70&title=…&link=…" (see lib/song) ----------
  // The editor's site script plays it if present, otherwise this does
  var musicBtn = d.querySelector("[data-storyly-music]"), songEl = d.getElementById("song");
  if (musicBtn) {
    var chosen = songEl ? songEl.textContent.trim() : "";
    if (/^https:/.test(chosen)) musicBtn.setAttribute("data-storyly-music", chosen);
    var songValue = musicBtn.getAttribute("data-storyly-music") || "";
    var songInfo = new URLSearchParams(songValue.split("#")[1] || "");
    if (songInfo.get("title")) {
      var credit = d.createElement(/^https:/.test(songInfo.get("link") || "") ? "a" : "span");
      credit.className = "song-credit";
      credit.textContent = songInfo.get("title");
      if (credit.tagName === "A") { credit.href = songInfo.get("link"); credit.target = "_blank"; credit.rel = "noopener"; }
      var songPlace = d.querySelector("footer") || d.body;
      songPlace.appendChild(credit);
    }
    d.addEventListener("DOMContentLoaded", function () {
      if (d.querySelector('script[data-storyly-runtime="site"]')) return;
      var part = (songInfo.get("t") || "").split(","), start = +part[0] || 0, end = +part[1] || 0, audio = null;
      musicBtn.addEventListener("click", function () {
        if (!songValue) return;
        if (!audio) {
          audio = new Audio(songValue.split("#")[0]);
          audio.volume = Math.min(1, Math.max(0, (+songInfo.get("v") || 80) / 100));
          audio.addEventListener("loadedmetadata", function () { if (start) audio.currentTime = start; });
          audio.addEventListener("timeupdate", function () { if (end > start && audio.currentTime >= end) audio.currentTime = start; });
          audio.addEventListener("ended", function () { audio.currentTime = start; audio.play(); });
        }
        if (audio.paused) { audio.play().catch(function () { musicBtn.classList.remove("sl-playing"); }); musicBtn.classList.add("sl-playing"); }
        else { audio.pause(); musicBtn.classList.remove("sl-playing"); }
      });
    });
  }
  function songPlaying() { return !!musicBtn && musicBtn.classList.contains("sl-playing"); }
  function startMusic() { if (musicBtn && musicBtn.getAttribute("data-storyly-music") && !songPlaying()) musicBtn.click(); }

  // The song waits while a video plays with sound
  function pauseSongFor(video) {
    var resume = false;
    video.addEventListener("play", function () { if (songPlaying()) { resume = true; musicBtn.click(); } });
    ["pause", "ended"].forEach(function (name) {
      video.addEventListener(name, function () { if (resume) { resume = false; startMusic(); } });
    });
  }
  if (mainVideo) pauseSongFor(mainVideo);

  // ---------- Opening: a gift box, a teddy, and the page inside its heart ----------
  feature("#gate", function (gate) {
    var root = d.documentElement, opened = false, done = false, film = null;
    if (!shown(gate) || (window.storylyPreview && window.storylyPreview.opened)) { gate.remove(); return; }
    root.classList.add("locked");
    if (!reduce) {
      try { film = giftFilm(gate); } catch (err) { console.warn("[page] opening without its film", err); }
    }
    function enter() {
      if (done) return; done = true;
      begin();
      gate.classList.add("open");
      for (var i = 0; i < (reduce ? 0 : 8); i++) petal(rnd(0, W), rnd(-H * 0.5, -10), rnd(-0.5, 0.5), rnd(0.8, 1.8), true);
      setTimeout(function () {
        if (film) film.stop();
        gate.remove(); root.classList.remove("locked");
      }, 1300);
    }
    function openGate() {
      if (opened) return; opened = true;
      if (window.storylyPreview) parent.postMessage({ type: "storyly:opened" }, "*");
      // Browsers only allow sound straight after a tap
      startMusic();
      if (!film) { enter(); return; }
      var skip = d.createElement("button");
      skip.type = "button"; skip.className = "gate-skip"; skip.textContent = "Seedha page par jaaiye";
      skip.addEventListener("click", enter);
      gate.appendChild(skip);
      gate.classList.add("filming");
      film.open(enter);
      skip.focus({ preventScroll: true });
    }
    // Without its button, a tap anywhere opens it
    (gate.querySelector(".gate-btn") || gate).addEventListener("click", openGate);
  });

  /**
   * The opening film: the gift box shakes, its lid flies off, sweets burst out, a teddy rises with her name on its
   * heart and waves, and that heart grows until the page is inside it. It only moves pictures that are already
   * there, which even slow phones can do smoothly. Returns null if it can't run.
   */
  function giftFilm(gate) {
    var stage = gate.querySelector(".gift-stage"), timers = [], stopped = false;
    if (!stage || !stage.animate) return null;
    function part(name) { return stage.querySelector(".gift-" + name); }
    var lid = part("lid"), teddy = part("teddy"), still = part("still"), wave = part("wave"), name = part("name"), glow = part("glow"), sweets = part("sweets"), heart = part("heart");
    if (!lid || !teddy || !still || !wave || !name || !glow || !sweets || !heart) return null;
    var broken = false, pictures = $$("img", stage), kinds = ["strawberry", "donut", "candy", "macaron", "heart", "cupcake", "star", "choco-0", "lolly", "cherry", "choco-6", "bow", "heart", "icecream"];
    var flying = kinds.map(function (kind) {
      var sweet = d.createElement("img");
      sweet.src = "/cute/" + kind + ".webp?v=${PICTURE_VERSION}"; sweet.alt = "";
      sweets.appendChild(sweet);
      return sweet;
    });
    pictures.forEach(function (picture) { if (picture.complete && !picture.naturalWidth) broken = true; picture.addEventListener("error", function () { broken = true; }); });
    var ready = Promise.race([
      Promise.all(pictures.concat(flying).map(function (picture) { return picture.decode ? picture.decode().catch(function () {}) : null; })),
      new Promise(function (ok) { setTimeout(ok, 2500); }),
    ]);
    function at(ms, run) { timers.push(setTimeout(function () { if (!stopped) run(); }, ms)); }
    function move(el, frames, ms, easing, delay) { return el.animate(frames, { duration: ms, easing: easing || "ease-out", delay: delay || 0, fill: "both" }); }
    function step(what) { gate.setAttribute("data-step", what); }

    function play(inside) {
      step("shake");
      var room = stage.getBoundingClientRect();
      stage.style.translate = "0 " + Math.round(H * 0.6 - (room.top + room.height / 2)) + "px";
      move(stage, [0, -3, 3, -5, 5, -6, 6, 0].map(function (a, i) { return { transform: "rotate(" + a + "deg) scale(" + (1 + i * 0.008) + ")" }; }).concat([{ transform: "none" }]), 950, "ease-in-out");

      at(950, function () {
        step("open");
        move(lid, [
          { transform: "none", opacity: 1 },
          { transform: "translate(14%,-58%) rotate(16deg)", opacity: 1, offset: 0.42 },
          { transform: "translate(92%,-18%) rotate(74deg)", opacity: 0 },
        ], 1350, "cubic-bezier(.2,.75,.4,1)");
        move(glow, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "scale(1.05)", offset: 0.4 }, { opacity: 0.75, transform: "scale(1)" }], 1500);
        var c = centerOf(stage), reachX = Math.min(W * 0.46, 380), reachY = Math.min(H * 0.34, 330);
        hearts(c.x, c.y, 20); confetti(c.x, c.y, 60);
        flying.forEach(function (sweet, i) {
          var angle = -Math.PI * (0.04 + 0.92 * ((i * 5) % flying.length) / (flying.length - 1)), x = Math.cos(angle) * reachX * rnd(0.75, 1.05), y = Math.sin(angle) * reachY * rnd(0.8, 1.1), turn = rnd(-90, 90);
          move(sweet, [
            { transform: "translate(0,0) scale(.1)", opacity: 0 },
            { opacity: 1, offset: 0.1 },
            { transform: "translate(" + x + "px," + y + "px) scale(" + rnd(0.85, 1.25) + ") rotate(" + turn + "deg)", opacity: 1, offset: 0.4, easing: "ease-in-out" },
            { transform: "translate(" + x * 1.04 + "px," + (y - 10) + "px) scale(1) rotate(" + turn * 1.2 + "deg)", opacity: 1, offset: 0.7, easing: "ease-in" },
            { transform: "translate(" + x * 1.1 + "px," + (y + H * 0.5) + "px) scale(.8) rotate(" + turn * 2 + "deg)", opacity: 0 },
          ], 4300, "cubic-bezier(.1,.8,.3,1)", i * 35);
        });
      });

      at(1450, function () {
        step("teddy");
        move(teddy, [{ transform: "translateY(26%) scale(.55)", opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: "translateY(-44%) scale(1.02)", opacity: 1 }], 1150, "cubic-bezier(.25,1.45,.4,1)");
      });
      at(2450, function () { move(name, [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "none" }], 700, "cubic-bezier(.3,1.6,.5,1)"); });
      // Hello
      [2900, 3500].forEach(function (from) {
        at(from, function () { still.style.opacity = 0; wave.style.opacity = 1; });
        at(from + 330, function () { still.style.opacity = 1; wave.style.opacity = 0; });
      });
      at(2900, function () { still.parentNode.animate([{ rotate: "0deg" }, { rotate: "-4deg" }, { rotate: "3deg" }, { rotate: "-3deg" }, { rotate: "0deg" }], { duration: 1500, easing: "ease-in-out" }); });

      at(4700, function () {
        step("heart");
        var box = still.getBoundingClientRect(), place = stage.getBoundingClientRect();
        // The middle of the heart it holds
        heart.style.left = box.left + box.width * 0.5 - place.left + "px";
        heart.style.top = box.top + box.height * 0.700 - place.top + "px";
        var grow = Math.sqrt(W * W + H * H) / 40;
        move(heart, [{ opacity: 0, transform: "scale(.35)" }, { opacity: 1, transform: "scale(1.2)", offset: 0.22, easing: "cubic-bezier(.6,0,.8,.5)" }, { opacity: 1, transform: "scale(" + grow + ")" }], 1250, "ease-out");
      });
      at(5850, inside);
    }
    return {
      open: function (inside) {
        ready.then(function () {
          if (stopped) return;
          if (broken) inside(); else play(inside);
        });
      },
      stop: function () { stopped = true; timers.forEach(clearTimeout); },
    };
  }

  var afterOpening = [];
  function begin() {
    d.documentElement.classList.add("begun");
    afterOpening.splice(0).forEach(function (run) { run(); });
  }
  if (!d.getElementById("gate")) begin();

  // ---------- Reveal on scroll ----------
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach(function (el) { io.observe(el); });

  // ---------- Age + time alive ----------
  var birthday = null;
  feature("[data-born]", function (bornEl) {
    var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    function parseBorn(s) {
      var m;
      if ((m = s.match(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) return new Date(+m[1], m[2] - 1, +m[3]);
      if ((m = s.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/))) return new Date(+m[3], m[2] - 1, +m[1]);
      if ((m = s.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+),?\s+(\d{4})/i))) { var i = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()); if (i > -1) return new Date(+m[3], i, +m[1]); }
      if ((m = s.match(/([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i))) { var j = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()); if (j > -1) return new Date(+m[3], j, +m[2]); }
      return null;
    }
    var born = parseBorn(bornEl.textContent);
    if (!born || isNaN(born)) return;
    birthday = born;
    var now = new Date(), age = now.getFullYear() - born.getFullYear();
    if (now.getMonth() < born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate())) age--;
    $$("[data-age]").forEach(function (el) { el.textContent = age; });
    var per = { days: 1 / 864e5, hours: 1 / 36e5, minutes: 1 / 6e4, beats: 72 / 6e4 };
    var grown = reduce ? 1 : 0, seen = reduce;
    function tick() {
      var ms = Date.now() - born.getTime();
      $$("[data-count]").forEach(function (el) {
        var rate = per[el.getAttribute("data-count")];
        if (rate) el.textContent = Math.floor(ms * rate * grown).toLocaleString("en-IN");
      });
    }
    var stats = d.querySelector(".stats");
    if (stats && !seen) new IntersectionObserver(function (entries, watcher) {
      if (!entries[0].isIntersecting) return;
      watcher.disconnect();
      var started = performance.now();
      requestAnimationFrame(function grow(now) {
        var p = Math.min(1, Math.max(0, (now - started) / 1900));
        grown = 1 - Math.pow(1 - p, 4);
        tick();
        if (p < 1) requestAnimationFrame(grow);
      });
    }, { threshold: 0.35 }).observe(stats);
    else grown = 1;
    tick();
    setInterval(tick, 1000);
  });

  // ---------- Viewer: photos large (swipe for the next, double tap for a heart), videos full screen with sound ----------
  feature(".lb", function (lb) {
    var img = lb.querySelector("img"), video = lb.querySelector("video"), close = lb.querySelector(".lb-close");
    if (!img || !video || !close) return;
    var gallery = $$(".photo-card").filter(function (card) { return card.querySelector("img:not(.art), video"); }), at = -1;
    var caption = d.createElement("p"), startX = null, startY = 0, swiped = false, tappedAt = 0;
    caption.className = "lb-caption";
    lb.insertBefore(caption, close);
    pauseSongFor(video);
    var viewer = dialog(lb, close, function () {
      lb.classList.remove("full");
      video.pause();
      at = -1;
      if (d.fullscreenElement === lb) d.exitFullscreen().catch(function () {});
    });
    function showMedia(media, text) {
      var isVideo = media.tagName === "VIDEO";
      img.hidden = isVideo;
      video.hidden = !isVideo;
      video.pause();
      caption.textContent = text || "";
      lb.classList.toggle("full", isVideo);
      if (!isVideo) {
        img.src = media.src;
        img.classList.remove("enter"); void img.offsetWidth; img.classList.add("enter");
        return;
      }
      load(media);
      video.src = media.currentSrc || media.src;
      video.currentTime = media.currentTime || 0;
      media.pause();
      var started = video.play();
      if (started) started.catch(function () {});
    }
    function openViewer(media, from) {
      showMedia(media, "");
      viewer.open(from);
      // iPhones can't make a page full screen, but there the viewer already covers everything.
      // In the editor's preview it only fills the pretend phone.
      if (media.tagName === "VIDEO" && lb.requestFullscreen && !window.storylyPreview) lb.requestFullscreen().catch(function () {});
    }
    function showPhoto(i) {
      at = (i + gallery.length) % gallery.length;
      var card = gallery[at], text = card.querySelector("figcaption");
      showMedia(card.querySelector("video, img:not(.art)"), text ? text.textContent.trim() : "");
    }
    function heart(x, y) {
      var big = d.createElement("div");
      big.className = "like";
      big.setAttribute("aria-hidden", "true");
      big.innerHTML = '<svg viewBox="0 0 32 30"><path d="M16 28C4 20 1 13 1 8.500A7.500 7.500 0 0 1 16 6.500 7.500 7.500 0 0 1 31 8.500C31 13 28 20 16 28Z"/></svg>';
      big.style.left = x + "px";
      big.style.top = y + "px";
      lb.appendChild(big);
      petals(x, y, 14);
      setTimeout(function () { big.remove(); }, 1100);
    }
    lb.addEventListener("pointerdown", function (e) { startX = e.target === video ? null : e.clientX; startY = e.clientY; swiped = false; });
    lb.addEventListener("pointerup", function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX;
      startX = null;
      if (at < 0 || gallery.length < 2 || Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(e.clientY - startY)) return;
      swiped = true;
      showPhoto(at + (dx < 0 ? 1 : -1));
    });
    lb.addEventListener("click", function (e) {
      if (swiped || e.target === video) return;
      if (e.target !== img) { viewer.close(); return; }
      var now = performance.now();
      if (now - tappedAt < 320) { heart(e.clientX, e.clientY); tappedAt = 0; } else tappedAt = now;
    });
    lb.addEventListener("keydown", function (e) {
      if (at < 0 || e.target === video) return;
      if (e.key === "ArrowRight") showPhoto(at + 1);
      if (e.key === "ArrowLeft") showPhoto(at - 1);
    });
    d.addEventListener("fullscreenchange", function () { if (!d.fullscreenElement && lb.classList.contains("full")) viewer.close(); });

    gallery.forEach(function (card, i) {
      var text = card.querySelector("figcaption");
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", "Photo badi kijiye" + (text ? ": " + text.textContent.trim() : ""));
      function open() {
        showPhoto(i);
        viewer.open(card);
        if (!video.hidden && lb.requestFullscreen && !window.storylyPreview) lb.requestFullscreen().catch(function () {});
      }
      card.addEventListener("click", open);
      card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
    // Every other video gets a full-screen button; a background's sits in the corner of its section
    $$("video[data-src]").forEach(function (v) {
      var bg = v.closest(".bg"), place = bg ? bg.parentNode : v.parentNode;
      if (v.closest(".photo-card, .gate")) return;
      var button = d.createElement("button");
      button.type = "button";
      button.className = "expand" + (bg ? " expand-bg" : "");
      button.setAttribute("aria-label", "Video full screen mein dekhiye");
      button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>';
      button.addEventListener("click", function () { openViewer(v, button); });
      place.appendChild(button);
    });
  });

  // ---------- Gallery: a ring of photos, turned with a finger, the arrows or the keyboard ----------
  feature(".carousel", function (ring) {
    var cards = $$(".photo-card", ring), n = cards.length;
    if (!n) return;
    // Two photos can't go round in a ring
    var loops = n > 2, at = 0, goal = 0, moving = false, touched = false, last = 0;
    function near(i) { var o = i - at; return loops ? ((o % n) + n * 1.5) % n - n / 2 : o; }
    function limit(x) { return loops ? x : Math.max(0, Math.min(n - 1, x)); }
    function place() {
      var width = cards[0].offsetWidth;
      cards.forEach(function (card, i) {
        var o = near(i), far = Math.abs(o), turn = Math.max(-52, Math.min(52, o * -36));
        // Cards change sides at the back of the ring, where they can't be seen
        var seen = Math.max(0, Math.min(1, 2.5 - far, loops ? (n / 2 - far) * 2.4 : 1));
        card.style.transform = "translateX(" + o * width * 0.6 + "px) translateZ(" + far * -150 + "px) rotateY(" + turn + "deg)";
        card.style.opacity = seen;
        card.style.filter = "brightness(" + (1 - Math.min(0.1, far * 0.06)) + ")";
        card.style.zIndex = 50 - Math.round(far * 10);
        card.style.visibility = seen > 0.02 ? "visible" : "hidden";
        card.classList.toggle("front", far < 0.5);
      });
      number.textContent = ((Math.round(at) % n) + n) % n + 1 + " / " + n;
    }
    function step(now) {
      var time = Math.min(0.05, (now - last) / 1000);
      last = now;
      at += (goal - at) * (1 - Math.exp(-time * 9));
      if (reduce || Math.abs(goal - at) < 0.001) { at = goal; moving = false; }
      place();
      if (moving) requestAnimationFrame(step);
    }
    function go(to) {
      goal = limit(to);
      if (moving) return;
      moving = true; last = performance.now();
      requestAnimationFrame(step);
    }
    /** Turns the short way round to a photo. */
    function show(i) { go(Math.round(at + near(i))); }

    var bar = d.createElement("div"), number = d.createElement("p");
    bar.className = "carousel-bar";
    function arrow(label, path, by) {
      var button = d.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", label);
      button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
      button.addEventListener("click", function () { touched = true; go(Math.round(goal) + by); });
      return button;
    }
    if (n > 1) {
      bar.appendChild(arrow("Pichhli photo", "M15 5l-7 7 7 7", -1));
      bar.appendChild(number);
      bar.appendChild(arrow("Agli photo", "M9 5l7 7-7 7", 1));
      ring.parentNode.insertBefore(bar, ring.nextSibling);
    }

    var press = null, dragged = false;
    ring.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      press = { x: e.clientX, at: at, last: e.clientX, time: performance.now(), speed: 0 };
      dragged = false; touched = true;
    });
    addEventListener("pointermove", function (e) {
      if (!press) return;
      var width = cards[0].offsetWidth * 0.6, now = performance.now();
      if (!dragged && Math.abs(e.clientX - press.x) < 8) return;
      if (!dragged) { dragged = true; ring.classList.add("held"); }
      press.speed = (press.last - e.clientX) / width / Math.max(1, now - press.time);
      press.last = e.clientX; press.time = now;
      go(press.at + (press.x - e.clientX) / width);
    });
    ["pointerup", "pointercancel"].forEach(function (type) {
      addEventListener(type, function () {
        if (!press) return;
        // A flick carries on to the next photo
        if (dragged) go(Math.round(goal + Math.max(-1, Math.min(1, performance.now() - press.time < 80 ? press.speed * 160 : 0))));
        press = null;
        ring.classList.remove("held");
      });
    });
    ring.addEventListener("dragstart", function (e) { e.preventDefault(); });
    // Comes before the cards' own click: only the photo in front opens, the others come to the front
    ring.addEventListener("click", function (e) {
      var card = e.target.closest(".photo-card");
      // A key press on a card also arrives as a click, with no pointer behind it
      if (dragged) { dragged = false; e.stopPropagation(); return; }
      if (card && !card.classList.contains("front")) { e.stopPropagation(); show(cards.indexOf(card)); }
    }, true);
    cards.forEach(function (card, i) {
      card.addEventListener("focus", function () { if (card.matches(":focus-visible")) { touched = true; show(i); } });
      card.addEventListener("keydown", function (e) {
        var by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, next = cards[(i + by + n) % n];
        if (!by || n < 2) return;
        e.preventDefault();
        // It must be visible before it can take focus
        next.style.visibility = "visible";
        touched = true;
        next.focus({ preventScroll: true });
        show(cards.indexOf(next));
      });
    });
    addEventListener("resize", place);
    place();

    // Turns slowly by itself until she touches it
    var seen = false;
    new IntersectionObserver(function (entries) { seen = entries[0].isIntersecting; }, { threshold: 0.5 }).observe(ring);
    if (!reduce && loops) setInterval(function () {
      if (seen && !touched && !d.hidden && !d.documentElement.classList.contains("locked")) go(Math.round(goal) + 1);
    }, 4200);
  });

  // ---------- Flip cards ----------
  $$(".flip").forEach(function (card) {
    card.addEventListener("click", function () {
      card.classList.toggle("flipped");
      if (card.classList.contains("flipped")) { var c = centerOf(card); petals(c.x, c.y, 6); }
    });
  });

  // ---------- Photos made of dots, full screen, in the shape of a paint splash ----------
  // Tapping the paint opens a full-screen view. Thousands of dots, drawn by the phone's graphics chip, burst out
  // from the finger and settle into each photo (cut out as a paint splash, different every time) and then her name.
  feature("#dots", function (section) {
    var opener = section.querySelector(".splat-open"), view = section.querySelector(".splash");
    if (!opener || !view) return;
    var canvas = view.querySelector("canvas"), next = view.querySelector(".splash-next"), close = view.querySelector(".splash-close");
    var COUNT = Math.min(innerWidth, innerHeight) < 700 ? 26000 : 40000;

    // The same seed always gives the same splash
    function seeded(seed) {
      return function (a, b) {
        seed = (seed * 16807) % 2147483647;
        return a + (seed / 2147483647) * (b - a);
      };
    }
    function ellipse(c, x, y, rx, ry) { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); }

    /**
     * Fills a paint splash: an uneven blob, arms that thin out and end in drops, loose droplets and running drips.
     * Returns the box around the blob, which is where the photo goes.
     */
    function paintSplat(c, w, h, seed) {
      var r = seeded(seed), cx = w / 2, cy = h * 0.46;
      var rx = Math.min(w * 0.4, h * 0.62), ry = Math.min(h * 0.33, w * 0.68), unit = Math.min(rx, ry);
      var waves = [[2, 0.05], [3, 0.07], [5, 0.055], [8, 0.035], [13, 0.018]].map(function (v) { return [v[0], v[1], r(0, 6.28)]; });
      function edge(a) {
        var k = waves.reduce(function (sum, v) { return sum + Math.sin(a * v[0] + v[2]) * v[1]; }, 0.95);
        return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
      }
      c.beginPath();
      for (var i = 0; i <= 160; i++) { var e = edge(i / 160 * 6.2832); if (i) c.lineTo(e[0], e[1]); else c.moveTo(e[0], e[1]); }
      c.closePath(); c.fill();

      var arms = Math.round(r(15, 20));
      for (var n = 0; n < arms; n++) {
        var a = (n + r(-0.35, 0.35)) / arms * 6.2832, half = r(0.07, 0.16);
        var one = edge(a - half), two = edge(a + half), root = edge(a);
        var long = unit * (r(0, 1) < 0.35 ? r(0.36, 0.62) : r(0.1, 0.3)), drop = unit * r(0.022, 0.062);
        var dx = Math.cos(a), dy = Math.sin(a);
        var tipX = Math.max(drop + 4, Math.min(w - drop - 4, root[0] + dx * long));
        var tipY = Math.max(drop + 4, Math.min(h - drop - 4, root[1] + dy * long));
        var neckX = root[0] + (tipX - root[0]) * 0.3, neckY = root[1] + (tipY - root[1]) * 0.3, thin = drop * 0.4;
        // Starts inside the blob, curves in to a thin neck, and swells into a drop
        c.beginPath();
        c.moveTo(cx + (one[0] - cx) * 0.93, cy + (one[1] - cy) * 0.93);
        c.quadraticCurveTo(neckX + dy * thin, neckY - dx * thin, tipX + dy * thin, tipY - dx * thin);
        c.lineTo(tipX - dy * thin, tipY + dx * thin);
        c.quadraticCurveTo(neckX - dy * thin, neckY + dx * thin, cx + (two[0] - cx) * 0.93, cy + (two[1] - cy) * 0.93);
        c.closePath(); c.fill();
        c.beginPath(); ellipse(c, tipX, tipY, drop, drop * r(0.85, 1.15));
        // Droplets thrown further along the same line
        for (var k = 0, far = long + drop * 2.4; k < 4; k++, far += unit * r(0.06, 0.2)) {
          var size = drop * r(0.14, 0.6) * (1 - k * 0.14);
          ellipse(c, root[0] + dx * far + r(-1, 1) * unit * 0.05, root[1] + dy * far + r(-1, 1) * unit * 0.05, size, size * r(0.8, 1.2));
        }
        c.fill();
      }
      c.beginPath();
      for (var m = 0; m < 46; m++) {
        var t = r(0, 6.2832), out = 1.1 + Math.pow(r(0, 1), 2) * 0.75, small = unit * r(0.004, 0.02);
        ellipse(c, cx + Math.cos(t) * rx * out, cy + Math.sin(t) * ry * out, small, small);
      }
      c.fill();
      // Paint running down
      for (var q = 0; q < 5; q++) {
        var low = edge(1.57 + (q - 2) * 0.24 + r(-0.07, 0.07)), thick = unit * r(0.018, 0.038);
        var bottom = Math.min(h - thick * 2 - 6, low[1] + unit * r(0.14, 0.62));
        c.beginPath();
        c.moveTo(low[0] - thick * 3.4, low[1] - unit * 0.1);
        c.quadraticCurveTo(low[0] - thick, low[1] + thick, low[0] - thick * 0.75, bottom);
        c.lineTo(low[0] + thick * 0.75, bottom);
        c.quadraticCurveTo(low[0] + thick, low[1] + thick, low[0] + thick * 3.4, low[1] - unit * 0.1);
        c.closePath(); c.fill();
        c.beginPath(); ellipse(c, low[0], bottom, thick * 1.25, thick * 1.7); c.fill();
      }
      return { x: cx - rx * 1.12, y: cy - ry * 1.12, w: rx * 2.24, h: ry * 2.24 };
    }
    function sheet(w, h) {
      var el = d.createElement("canvas");
      el.width = w; el.height = h;
      return el.getContext("2d", { willReadFrequently: true });
    }

    // ---------- The paint to tap ----------
    function drawOpener() {
      var el = opener.querySelector("canvas"), w = opener.clientWidth, h = opener.clientHeight;
      if (!w) return;
      el.width = w * dpr; el.height = h * dpr;
      var c = el.getContext("2d");
      c.scale(dpr, dpr);
      var paint = c.createRadialGradient(w * 0.4, h * 0.3, 0, w / 2, h / 2, w * 0.62);
      paint.addColorStop(0, "#bd6488"); paint.addColorStop(0.5, "#a94a74"); paint.addColorStop(1, "#8a3560");
      c.fillStyle = paint;
      paintSplat(c, w, h, 4711);
      // Wet shine, only where there is paint
      c.globalCompositeOperation = "source-atop";
      [[0.36, 0.24, 0.15, 0.04, -0.5, 0.24], [0.6, 0.2, 0.05, 0.018, 0.3, 0.22]].forEach(function (s) {
        c.save();
        c.translate(w * s[0], h * s[1]); c.rotate(s[4]); c.scale(w * s[2], h * s[3]);
        var shine = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        shine.addColorStop(0, "rgba(255,255,255," + s[5] * 1.6 + ")"); shine.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = shine; c.fillRect(-1, -1, 2, 2);
        c.restore();
      });
    }
    drawOpener();
    addEventListener("resize", drawOpener);

    // ---------- What gets drawn ----------
    // Once her own photos are in, leave out the sample ones
    var photos = $$(".dots-photos img", section), own = photos.filter(function (p) { return !/^data:image.svg/.test(p.src) && !/^https:.{2}images[.](unsplash|pexels)[.]com/.test(p.src); });
    if (own.length) photos = own;
    var nameEl = d.querySelector("[data-storyly-recipient]"), name = nameEl ? nameEl.textContent.trim() : "";
    var family = getComputedStyle(d.documentElement).getPropertyValue("--script").trim() || "cursive";
    var loaded = null, usable = [];
    /** Her photos (only those that can be read), ready to draw. Started early, so a tap doesn't have to wait. */
    function loadAll() {
      if (loaded) return loaded;
      var font = Promise.race([
        Promise.all(fontsAdded).then(function () { return d.fonts && d.fonts.load("100px " + family, name); }).catch(function () {}),
        new Promise(function (ok) { setTimeout(ok, 3000); }),
      ]);
      loaded = Promise.all([font].concat(photos.map(function (p) {
        p.loading = "eager";
        return Promise.race([
          p.decode().then(function () { return p; }, function () { return null; }),
          new Promise(function (ok) { setTimeout(function () { ok(null); }, 12000); }),
        ]);
      }))).then(function (all) {
        var ready = all.slice(1).filter(Boolean);
        usable = ready;
        // Try again next time if the internet was too slow
        if (ready.length < photos.length) loaded = null;
        return ready;
      });
      return loaded;
    }
    var near = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { near.disconnect(); loadAll(); }
    }, { rootMargin: "1200px 0px" });
    near.observe(section);

    function drawCover(c, img, box) {
      var scale = Math.max(box.w / img.naturalWidth, box.h / img.naturalHeight), w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      c.save();
      c.beginPath(); c.rect(box.x, box.y, box.w, box.h); c.clip();
      // Photos are usually best a little above their middle, where faces are
      c.drawImage(img, box.x + (box.w - w) / 2, box.y + (box.h - h) * 0.35, w, h);
      c.restore();
    }
    function drawName(c, w, h) {
      var words = name.split(/\s+/), size = Math.min(h * 0.4, 400), widest;
      do {
        size -= 4;
        c.font = size + "px " + family;
        widest = Math.max.apply(null, words.map(function (word) { return c.measureText(word).width; }));
      } while (size > 20 && (widest > w * 0.78 || words.length * size * 1.15 > h * 0.8));
      c.textAlign = "center"; c.textBaseline = "middle";
      words.forEach(function (word, i) { c.fillText(word, w / 2, h / 2 + (i - (words.length - 1) / 2) * size * 1.15); });
    }

    // ---------- Drawing with the graphics chip ----------
    var gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    var program = null, at = {}, uniform = {}, buffers = [];
    function shader(type, code) {
      var s = gl.createShader(type);
      gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    if (gl) try {
      program = gl.createProgram();
      gl.attachShader(program, shader(gl.VERTEX_SHADER, [
        "attribute vec2 aFrom, aTo, aSeed; attribute vec4 aFromColor, aToColor;",
        "uniform float uProgress, uFromSize, uToSize, uRatio; varying vec4 vColor;",
        "void main() {",
        "  float p = clamp((uProgress - aSeed.x * 0.4) / 0.6, 0.0, 1.0);",
        "  p = p * p * p * (p * (p * 6.0 - 15.0) + 10.0);",
        "  float flight = sin(p * 3.14159), angle = aSeed.y * 6.2832 + p * 3.5;",
        "  vec2 shape = vec2(1.0, 1.0 / uRatio);",
        "  vec2 pos = mix(aFrom, aTo, p) + vec2(cos(angle), sin(angle)) * shape * flight * (0.1 + aSeed.x * 0.4);",
        "  gl_Position = vec4(pos, 0.0, 1.0);",
        "  gl_PointSize = mix(uFromSize, uToSize, p) * (0.82 + aSeed.y * 0.36) * (1.0 + flight * 0.5);",
        "  vColor = mix(aFromColor, aToColor, p);",
        "}"].join("\n")));
      gl.attachShader(program, shader(gl.FRAGMENT_SHADER, [
        "precision mediump float; varying vec4 vColor;",
        "void main() {",
        "  float a = smoothstep(0.5, 0.36, length(gl_PointCoord - 0.5)) * vColor.a;",
        "  if (a < 0.01) discard;",
        "  gl_FragColor = vec4(vColor.rgb * a, a);",
        "}"].join("\n")));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      ["aFrom", "aTo", "aSeed", "aFromColor", "aToColor"].forEach(function (n) { at[n] = gl.getAttribLocation(program, n); gl.enableVertexAttribArray(at[n]); });
      ["uProgress", "uFromSize", "uToSize", "uRatio"].forEach(function (n) { uniform[n] = gl.getUniformLocation(program, n); });
      var seeds = new Float32Array(COUNT * 2);
      for (var i = 0; i < seeds.length; i++) seeds[i] = Math.random();
      use("aSeed", upload(seeds), 2);
    } catch (err) { console.warn("[page] showing photos without dots", err); program = null; }
    function upload(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    function use(attribute, buffer, size) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.vertexAttribPointer(at[attribute], size, gl.FLOAT, false, 0, 0); }
    /** A picture: where every dot goes, its colour, and how big the dots are (as a share of the width). */
    function picture(size, place) {
      var pos = new Float32Array(COUNT * 2), color = new Float32Array(COUNT * 4);
      for (var i = 0; i < COUNT; i++) {
        var dot = place(i);
        pos[i * 2] = dot[0]; pos[i * 2 + 1] = dot[1];
        for (var k = 0; k < 4; k++) color[i * 4 + k] = dot[2 + k];
      }
      var made = { pos: upload(pos), color: upload(color), size: size };
      buffers.push(made.pos, made.color);
      return made;
    }
    // The gaps between dots let the light background through, so photos are made a little deeper
    function bright(v) { return Math.min(1, Math.pow(v / 255, 1.1)); }

    function photoPicture(img, w, h, seed) {
      var mask = sheet(w, h), box = paintSplat(mask, w, h, seed), inside = mask.getImageData(0, 0, w, h).data, area = 0;
      for (var i = 3; i < inside.length; i += 4) if (inside[i] > 127) area++;
      var c = sheet(w, h);
      drawCover(c, img, box);
      var px = c.getImageData(0, 0, w, h).data;
      // Evenly spread, but shifted a little, so no grid shows
      var gap = Math.sqrt(area / (COUNT * 0.985 * 0.866)), dots = [], row = 0;
      for (var y = gap / 2; y < h; y += gap * 0.866, row++) for (var x = (row % 2) * gap / 2; x < w; x += gap) {
        var dx = x + rnd(-0.22, 0.22) * gap, dy = y + rnd(-0.22, 0.22) * gap, m = Math.floor(dy) * w + Math.floor(dx);
        if (dx >= 0 && dx < w && dy >= 0 && dy < h && inside[m * 4 + 3] > 127) dots.push([dx, dy]);
      }
      // In a random order, so dots cross the whole screen between pictures
      for (var n = dots.length - 1; n > 0; n--) { var j = Math.floor(Math.random() * (n + 1)), hold = dots[n]; dots[n] = dots[j]; dots[j] = hold; }
      var left = Math.ceil(box.x) + 1, right = Math.floor(box.x + box.w) - 2, top = Math.ceil(box.y) + 1, bottom = Math.floor(box.y + box.h) - 2;
      return picture(gap * 1.16 / w, function (i) {
        var dot = dots[i];
        if (!dot) return [rnd(-1, 1), rnd(-1, 1), 0, 0, 0, 0];
        // Splashes beyond the photo take the colour at its nearest edge
        var sx = Math.max(0, left, Math.min(right, w - 1, Math.floor(dot[0]))), sy = Math.max(0, top, Math.min(bottom, h - 1, Math.floor(dot[1]))), p = (sy * w + sx) * 4;
        return [dot[0] / w * 2 - 1, 1 - dot[1] / h * 2, bright(px[p]), bright(px[p + 1]), bright(px[p + 2]), 1];
      });
    }
    function namePicture(w, h) {
      var c = sheet(w, h), lit = [];
      c.fillStyle = "#fff";
      drawName(c, w, h);
      var px = c.getImageData(0, 0, w, h).data;
      for (var i = 0; i < w * h; i++) if (px[i * 4 + 3] > 120) lit.push(i);
      return picture(Math.max(2 / w, 0.0042), function (i) {
        // Some dots stay behind as pastel confetti
        if (!lit.length || i % 7 === 0) return [rnd(-1, 1), rnd(-1, 1), 1, rnd(0.55, 0.85), rnd(0.75, 1), rnd(0.3, 0.8)];
        var p = lit[Math.floor(Math.random() * lit.length)], glow = rnd(0.82, 1);
        return [((p % w) + Math.random()) / w * 2 - 1, 1 - (Math.floor(p / w) + Math.random()) / h * 2, glow * 0.68, glow * 0.24, glow * 0.42, 0.95];
      });
    }

    // ---------- Opening, changing pictures, closing ----------
    var open = false, opening = 0, scenes2 = [], index = -1, from = null, to = null, startedAt = 0, changeAt = 0, looping = false, builtFor = "";
    var tap = [0, 0], wantedFull = false, DURATION = reduce ? 1 : 3000;
    var splashSeed = Math.floor(rnd(1, 90000));

    /** Makes every picture for the screen's current size. Shapes stay the same when the phone is turned. */
    function build(images) {
      var W2 = view.clientWidth, H2 = view.clientHeight;
      if (!W2 || !H2) return;
      builtFor = W2 + "x" + H2;
      var w = Math.round(Math.sqrt(420000 * W2 / H2)), h = Math.round(w * H2 / W2);
      canvas.width = Math.round(W2 * dpr); canvas.height = Math.round(H2 * dpr);
      if (!program) {
        // Without the graphics chip: the same shapes, as still pictures
        scenes2 = images.map(function (img, i) { return { img: img, seed: splashSeed + i * 97 }; });
        if (name) scenes2.push({ name: true });
        return;
      }
      buffers.forEach(function (b) { gl.deleteBuffer(b); });
      buffers = []; scenes2 = [];
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uniform.uRatio, H2 / W2);
      images.forEach(function (img, i) {
        try { scenes2.push(photoPicture(img, w, h, splashSeed + i * 97)); } catch (err) { console.warn("[page] a photo can't be turned into dots", err); }
      });
      if (name) {
        var written = namePicture(w, h);
        written.name = true;
        scenes2.push(written);
      }
      // Every dot starts under the finger
      from = to = picture(0.006, function () {
        var a = rnd(0, 6.283), far = Math.pow(Math.random(), 2) * 0.09;
        return [tap[0] + Math.cos(a) * far, tap[1] + Math.sin(a) * far * W2 / H2, 0.96, 0.39, 0.63, 1];
      });
    }
    function go(i) {
      if (!scenes2.length) return;
      index = i % scenes2.length;
      view.setAttribute("data-picture", index);
      view.setAttribute("data-kind", scenes2[index].name ? "name" : "photo");
      changeAt = performance.now() + DURATION + 4500;
      if (!program) { drawStill(scenes2[index]); return; }
      from = to; to = scenes2[index];
      startedAt = performance.now();
      use("aFrom", from.pos, 2); use("aFromColor", from.color, 4);
      use("aTo", to.pos, 2); use("aToColor", to.color, 4);
      gl.uniform1f(uniform.uFromSize, from.size * canvas.width);
      gl.uniform1f(uniform.uToSize, to.size * canvas.width);
    }
    function drawStill(scene) {
      var c = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
      if (!c) return;
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#a33a67";
      if (scene.name) { drawName(c, w, h); return; }
      var box = paintSplat(c, w, h, scene.seed);
      c.globalCompositeOperation = "source-atop";
      drawCover(c, scene.img, box);
    }
    function draw(now) {
      if (!open) { looping = false; return; }
      if (!reduce && scenes2.length > 1 && now > changeAt) go(index + 1);
      if (program) {
        gl.uniform1f(uniform.uProgress, Math.min(1, (now - startedAt) / DURATION));
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS, 0, COUNT);
      }
      requestAnimationFrame(draw);
    }

    function openSplash(e) {
      if (open) return;
      open = true;
      var turn = ++opening, r = opener.getBoundingClientRect();
      // A keyboard press has no position: start from the middle of the paint
      var x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
      tap = [x / innerWidth * 2 - 1, 1 - y / innerHeight * 2];
      view.style.setProperty("--x", x + "px"); view.style.setProperty("--y", y + "px");
      view.classList.add("show", "waiting");
      view.setAttribute("aria-hidden", "false");
      d.documentElement.classList.add("locked");
      close.focus({ preventScroll: true });
      // Real full screen where the browser allows it (not on iPhones, where this view covers the whole page anyway).
      // In the editor's preview it only fills the pretend phone.
      wantedFull = !window.storylyPreview && !!view.requestFullscreen;
      var ready = wantedFull ? view.requestFullscreen().catch(function () { wantedFull = false; }) : Promise.resolve();
      // The screen's final size is only known once full screen has settled
      var settled = Promise.race([ready, new Promise(function (ok) { setTimeout(ok, 900); })]).then(function () {
        return new Promise(function (ok) { setTimeout(ok, 120); });
      });
      Promise.all([loadAll(), settled]).then(function (all) {
        if (!open || turn !== opening) return;
        build(all[0]);
        view.classList.remove("waiting");
        if (!scenes2.length) return closeSplash();
        next.hidden = scenes2.length < 2;
        go(0);
        if (!looping) { looping = true; requestAnimationFrame(draw); }
      }).catch(function (err) { console.error("[page] dots", err); closeSplash(); });
    }
    function closeSplash() {
      if (!open) return;
      open = false; opening++;
      index = -1;
      view.classList.remove("show", "waiting");
      view.removeAttribute("data-picture");
      view.setAttribute("aria-hidden", "true");
      d.documentElement.classList.remove("locked");
      if (d.fullscreenElement === view) d.exitFullscreen().catch(function () {});
      opener.focus({ preventScroll: true });
      setTimeout(function () { if (!open) opener.focus({ preventScroll: true }); }, 350);
    }
    opener.addEventListener("click", openSplash);
    close.addEventListener("click", closeSplash);
    next.addEventListener("click", function () { go(index + 1); });
    d.addEventListener("fullscreenchange", function () {
      // Leaving full screen (the back button, or Escape) closes the view too
      if (open && wantedFull && d.fullscreenElement !== view) closeSplash();
    });
    view.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeSplash();
      if (e.key !== "Tab") return;
      e.preventDefault();
      (d.activeElement === close && !next.hidden ? next : close).focus();
    });
    // Turning the phone, or the browser's bars moving, changes the space: fit the pictures to it again
    var resizing = 0;
    addEventListener("resize", function () {
      clearTimeout(resizing);
      resizing = setTimeout(function () {
        if (!open || index < 0 || builtFor === view.clientWidth + "x" + view.clientHeight) return;
        // With the photos it already has: waiting for slow ones would leave the old shape on screen
        var keep = index;
        build(usable);
        go(keep);
      }, 250);
    });
    canvas.addEventListener("webglcontextlost", function (e) {
      // The phone took its graphics memory back; a canvas can't change kind, so start again with a still-picture one
      e.preventDefault();
      closeSplash();
      program = null;
      var fresh = canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      canvas = fresh;
    });
  });

  // ---------- Cake ----------
  feature("#cake", function (section) {
    var cake = section.querySelector(".cake"), holder = cake.querySelector(".candles"), blow = section.querySelector(".blow");
    var micBtn = section.querySelector(".mic"), micNote = section.querySelector(".mic-note"), micHint = micNote ? micNote.textContent : "";
    var micOn = false, micWait = 0, songWaiting = false, puffedAt = -1e9;
    function setting(id) { var el = d.getElementById(id); return el ? el.textContent.trim() : ""; }

    // As many candles as chosen
    var count = Math.max(1, Math.min(7, parseInt(setting("candle-count"), 10) || 3)), candles = $$(".candle", holder);
    while (candles.length < count) { holder.appendChild(candles[0].cloneNode(true)); candles = $$(".candle", holder); }
    while (candles.length > count) candles.pop().remove();
    candles.forEach(function (c, i) { c.setAttribute("aria-label", "Candle " + (i + 1) + " bujhaiye"); });

    function check() {
      if (section.classList.contains("done") || !candles.every(function (c) { return c.classList.contains("out"); })) return;
      section.classList.add("done");
      stopListening();
      var c = centerOf(cake);
      setTimeout(function () { confetti(c.x, c.y, 180); show(3); }, 300);
      if (blow) blow.textContent = "Phir se jalaiye";
    }
    function putOut(c) { if (c) { c.classList.add("out"); check(); } }
    function puff() {
      puffedAt = performance.now();
      section.classList.remove("puffed"); void section.offsetWidth; section.classList.add("puffed");
    }
    candles.forEach(function (c) { c.addEventListener("click", function () { putOut(c); }); });
    if (blow) blow.addEventListener("click", function () {
      if (section.classList.contains("done")) {
        section.classList.remove("done");
        candles.forEach(function (c) { c.classList.remove("out"); });
        blow.textContent = "Bina mic ke bujhaiye";
        if (micNote) micNote.textContent = micHint;
        return;
      }
      puff();
      candles.forEach(function (c, i) { setTimeout(function () { putOut(c); }, i * 220); });
    });

    // Blowing into the microphone. This page never gets the microphone: the page around it listens
    // and only says "a blow happened" (lib/blow-detector). Each puff puts out one candle.
    function micEnded(message) {
      if (!micOn) return;
      micOn = false;
      clearTimeout(micWait);
      micBtn.disabled = false;
      section.classList.remove("listening");
      micNote.textContent = message || micHint;
      if (songWaiting) { songWaiting = false; startMusic(); }
    }
    function stopListening() {
      if (!micOn) return;
      parent.postMessage({ type: "storyly:blow-stop" }, "*");
      micEnded();
    }
    if (micBtn && micNote) {
      micBtn.addEventListener("click", function () {
        if (micOn) return;
        micOn = true;
        micBtn.disabled = true;
        // The song coming out of the phone would reach its own microphone
        songWaiting = songPlaying();
        if (songWaiting) musicBtn.click();
        micNote.textContent = "Mic ki permission dijiye…";
        // No answer means nothing around this page can listen (e.g. the file was opened on its own)
        micWait = setTimeout(function () { micEnded("Yahan mic nahi chalega. Candles par tap karke bujhaiye."); }, 2500);
        if (parent !== window) parent.postMessage({ type: "storyly:blow-start" }, "*");
      });
      addEventListener("message", function (e) {
        if (e.source !== parent || !e.data || !micOn) return;
        if (e.data.type === "storyly:blow") { puff(); putOut(candles.filter(function (c) { return !c.classList.contains("out"); })[0]); }
        if (e.data.type !== "storyly:blow-status") return;
        clearTimeout(micWait);
        if (e.data.status === "listening") {
          section.classList.add("listening");
          micNote.textContent = "Ab phone ke mic ke paas lambi phoonk maariye!";
        } else if (e.data.status === "denied") micEnded("Mic ki permission nahi mili. Candles par tap karke bujhaiye.");
        else if (e.data.status === "unavailable") micEnded("Is browser mein mic nahi chal raha. Candles par tap karke bujhaiye.");
        else if (e.data.status === "ended") micEnded("Mic band ho gaya. Phir se try kijiye, ya candles par tap kijiye.");
      });
    }

    // The 3D cake gets ready early: its code downloads while the opening shows, and it is built once the page has
    // opened (or sooner, if she is already close). Until then, or if it can't load, the simple cake shows.
    var building = false, saving = navigator.connection && navigator.connection.saveData;
    function fetchCake() {
      // Both files at once: normally the second is only found after the first has arrived
      ["three.module.min.js", "three.core.min.js"].forEach(function (file) {
        var link = d.createElement("link");
        link.rel = "modulepreload"; link.href = "https://cdn.jsdelivr.net/npm/three@0.178.0/build/" + file;
        link.setAttribute("fetchpriority", "low");
        d.head.appendChild(link);
      });
    }
    function prepareCake() {
      if (building || !shown(cake)) return;
      building = true;
      near.disconnect();
      import("https://cdn.jsdelivr.net/npm/three@0.178.0/build/three.module.min.js")
        .then(buildCake)
        .catch(function (err) { console.warn("[page] showing the simple cake", err); });
    }
    var near = new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) prepareCake(); }, { rootMargin: "1600px 0px" });
    near.observe(cake);
    if (!saving && shown(cake)) {
      if (d.readyState === "complete") fetchCake(); else addEventListener("load", fetchCake);
      afterOpening.push(function () {
        setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(prepareCake, { timeout: 1200 }); else prepareCake(); }, 3600);
      });
      if (d.documentElement.classList.contains("begun")) afterOpening.splice(0).forEach(function (run) { run(); });
    }

    function buildCake(T) {
      var look = {
        vanilla: { cream: 0xfff1dc, glaze: 0x3b170c, piping: 0xfff8ec },
        chocolate: { cream: 0x5b2f1e, glaze: 0x241009, piping: 0xf6e3cb },
        strawberry: { cream: 0xdd92ab, glaze: 0x4a2012, piping: 0xf5e6e4 },
        "red-velvet": { cream: 0x8f1727, glaze: 0xfff1df, piping: 0xfff6ea },
      }[setting("cake-flavour")] || { cream: 0xfff1dc, glaze: 0x3b170c, piping: 0xfff8ec };

      var canvas = d.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(dpr);
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      var scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 50), world = new T.Group();
      camera.position.set(0, 5.3, 13.6);
      camera.lookAt(0, 2.3, 0);
      scene.add(world);

      // A pink room with a few soft lamps, for reflections
      var room = new T.Scene();
      room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: 0x9a6f86, side: T.BackSide })));
      [[-8, 8, 6, 5, 0xffdfb8], [9, 6, 3, 3, 0xffc9d8], [0, 12, -4, 4, 0xfff4e2]].forEach(function (l) {
        var lamp = new T.Mesh(new T.SphereGeometry(2.4, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(l[4]).multiplyScalar(l[3]) }));
        lamp.position.set(l[0], l[1], l[2]); room.add(lamp);
      });
      var pmrem = new T.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(room, 0.03).texture;
      pmrem.dispose();

      var key = new T.SpotLight(0xffe6c4, 260, 40, 0.5, 0.7);
      key.position.set(-5, 10, 7); key.target.position.set(0, 1.6, 0);
      key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 5;
      scene.add(key, key.target);
      var rim = new T.DirectionalLight(0xff9fc0, 1.1);
      rim.position.set(6, 4, -6); scene.add(rim);

      function texture(w, h, paint, repeat) {
        var c = d.createElement("canvas"); c.width = w; c.height = h;
        paint(c.getContext("2d"), w, h);
        var t = new T.CanvasTexture(c);
        t.wrapS = t.wrapT = T.RepeatWrapping;
        if (repeat) t.repeat.set(repeat[0], repeat[1]);
        return t;
      }
      function add3(geometry, material, parent) {
        var m = new T.Mesh(geometry, material);
        m.castShadow = m.receiveShadow = true;
        (parent || world).add(m);
        return m;
      }
      /**
       * Joins everything in a group into one mesh per material. The berries and drips alone were over 100
       * separate things to draw, twice each because of the shadows.
       */
      function join(group) {
        var sets = new Map();
        group.updateMatrixWorld(true);
        group.traverse(function (m) {
          if (!m.isMesh) return;
          if (!sets.has(m.material)) sets.set(m.material, { position: [], normal: [], uv: [], index: [] });
          var set = sets.get(m.material), geometry = m.geometry.clone().applyMatrix4(m.matrixWorld), first = set.position.length / 3, i;
          ["position", "normal", "uv"].forEach(function (name) {
            var values = geometry.attributes[name].array;
            for (i = 0; i < values.length; i++) set[name].push(values[i]);
          });
          for (i = 0; i < geometry.index.count; i++) set.index.push(first + geometry.index.getX(i));
          geometry.dispose();
        });
        sets.forEach(function (set, material) {
          var all = new T.BufferGeometry();
          all.setAttribute("position", new T.Float32BufferAttribute(set.position, 3));
          all.setAttribute("normal", new T.Float32BufferAttribute(set.normal, 3));
          all.setAttribute("uv", new T.Float32BufferAttribute(set.uv, 2));
          all.setIndex(set.index);
          add3(all, material);
        });
      }
      var small = new T.Group();
      var V = function (x, y) { return new T.Vector2(x, y); };
      // Cream smoothed with a knife: long uneven lines around the cake
      var strokes = texture(512, 256, function (c, w, h) {
        c.fillStyle = "#808080"; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 420; i++) {
          var v = Math.floor(rnd(90, 170));
          c.fillStyle = "rgba(" + v + "," + v + "," + v + ",.35)";
          c.fillRect(rnd(-60, w), rnd(0, h), rnd(60, 340), rnd(1, 4));
        }
      }, [2, 1]);
      var cream = new T.MeshPhysicalMaterial({ color: look.cream, roughness: 0.58, bumpMap: strokes, bumpScale: 1.6, sheen: 0.6, sheenRoughness: 0.5, sheenColor: 0xfff3e0, clearcoat: 0.18, clearcoatRoughness: 0.45 });
      var glaze = new T.MeshPhysicalMaterial({ color: look.glaze, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
      var piping = new T.MeshPhysicalMaterial({ color: look.piping, roughness: 0.5, sheen: 0.4, sheenColor: 0xffffff });
      var plate = new T.MeshPhysicalMaterial({ color: 0xd9a3b5, roughness: 0.22, clearcoat: 1 });

      // Stand
      add3(new T.LatheGeometry([V(0, -1.2), V(1.35, -1.2), V(1.38, -1.12), V(0.55, -0.98), V(0.3, -0.6), V(0.34, -0.3), V(0.9, -0.14), V(2.78, -0.1), V(2.9, -0.02), V(2.9, 0.06), V(2.8, 0.08), V(2.74, 0.02), V(0, 0.02)], 96), plate);

      function tier(radius, bottom, height) {
        // The extra points keep the shading flat: a lathe blends it around every corner
        var edge = 0.16, points = [V(0, bottom), V(radius - 0.01, bottom), V(radius, bottom + 0.01), V(radius, bottom + 0.03), V(radius, bottom + height / 2)];
        for (var i = 0; i <= 8; i++) {
          var a = i / 8 * Math.PI / 2;
          points.push(V(radius - edge + Math.cos(a) * edge, bottom + height - edge + Math.sin(a) * edge));
        }
        points.push(V(0, bottom + height));
        add3(new T.LatheGeometry(points, 128), cream);
        // Glaze on top, running down the sides in uneven drips
        var top = bottom + height, out = radius + 0.035;
        add3(new T.LatheGeometry([V(0, top + 0.06), V(radius - 0.12, top + 0.06), V(radius - 0.02, top + 0.03), V(out, top - 0.06), V(out, top - 0.16), V(radius - 0.06, top - 0.2)].reverse(), 128), glaze);
        var drips = Math.round(radius * 17);
        for (var j = 0; j < drips; j++) {
          var angle = j / drips * Math.PI * 2 + rnd(-0.03, 0.03), thick = rnd(0.075, 0.12), long = rnd(0.05, height * 0.46);
          var drip = add3(new T.CapsuleGeometry(thick, long, 4, 10), glaze, small);
          drip.scale.z = 0.62;
          drip.position.set(Math.sin(angle) * (radius + 0.005), top - 0.13 - long / 2, Math.cos(angle) * (radius + 0.005));
          drip.rotation.y = angle;
        }
        return top + 0.06;
      }
      var ledge = tier(2.25, 0.05, 1.45), top = tier(1.4, ledge, 1.25);

      // Piped cream: a star-shaped swirl that narrows to a point
      var profile = [];
      for (var i = 0; i <= 22; i++) { var t = i / 22; profile.push(V(Math.max(0.001, Math.pow(1 - t, 0.75) * 0.2 * (1 + 0.12 * Math.sin(t * 20))), t * 0.34)); }
      var swirl = new T.LatheGeometry(profile, 64), sp = swirl.attributes.position;
      for (var v = 0; v < sp.count; v++) {
        var x = sp.getX(v), z = sp.getZ(v), around = Math.atan2(z, x), bulge = 1 + 0.16 * Math.cos(6 * around + sp.getY(v) * 16);
        sp.setX(v, x * bulge); sp.setZ(v, z * bulge);
      }
      swirl.computeVertexNormals();
      function ring(radius, y, n, size) {
        var m = new T.InstancedMesh(swirl, piping, n), dummy = new T.Object3D();
        for (var k = 0; k < n; k++) {
          var a = k / n * Math.PI * 2;
          dummy.position.set(Math.sin(a) * radius, y, Math.cos(a) * radius);
          dummy.rotation.y = a; dummy.scale.setScalar(size);
          dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix);
        }
        m.castShadow = m.receiveShadow = true;
        world.add(m);
      }
      ring(2.42, 0.06, 34, 0.95);
      ring(1.55, ledge - 0.02, 24, 0.8);
      ring(1.17, top - 0.02, 18, 0.85);

      // Berries, resting on the ledge and between the swirls
      var seeds = texture(256, 256, function (c, w, h) {
        c.fillStyle = "#c3122a"; c.fillRect(0, 0, w, h);
        for (var r = 0; r < 9; r++) for (var q = 0; q < 12; q++) {
          c.fillStyle = "#f0c46a";
          c.beginPath(); c.ellipse((q + (r % 2) / 2) * w / 12 + 6, r * h / 9 + 14, 2.4, 4.4, 0, 0, 6.283); c.fill();
        }
      });
      seeds.colorSpace = T.SRGBColorSpace;
      var red = new T.MeshPhysicalMaterial({ map: seeds, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 });
      var leaf = new T.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.6, side: T.DoubleSide });
      var blue = new T.MeshPhysicalMaterial({ color: 0x27305e, roughness: 0.5, clearcoat: 0.25, sheen: 1, sheenColor: 0x8fa0d8 });
      var berry = new T.LatheGeometry([V(0.001, -0.3), V(0.07, -0.27), V(0.15, -0.16), V(0.21, 0), V(0.225, 0.12), V(0.17, 0.21), V(0.001, 0.23)].reduce(function (all, p, k, list) {
        if (k) { var b = list[k - 1]; all.push(V((b.x + p.x) / 2 + 0.006, (b.y + p.y) / 2)); }
        all.push(p); return all;
      }, []), 32);
      function strawberry(angle, radius, y, size) {
        var g = new T.Group();
        add3(berry, red, g);
        for (var k = 0; k < 6; k++) {
          var l = add3(new T.ConeGeometry(0.045, 0.17, 5), leaf, g), a = k / 6 * 6.283;
          l.position.set(Math.cos(a) * 0.09, 0.235, Math.sin(a) * 0.09);
          l.rotation.set(Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35);
        }
        g.scale.setScalar(size);
        g.position.set(Math.sin(angle) * radius, y + 0.2 * size, Math.cos(angle) * radius);
        g.rotation.set(rnd(0.9, 1.5), angle + rnd(-0.6, 0.6), rnd(-0.3, 0.3), "YXZ");
        small.add(g);
      }
      [-0.75, -0.42, 0.5, 0.85, 2.3, 2.7, 3.9, 4.3].forEach(function (a) { strawberry(a, 1.92, ledge, rnd(1, 1.25)); });
      [-0.58, -0.25, 0.32, 0.68, 1.05, 2.5, 2.95, 4.1, 4.5].forEach(function (a) {
        var b = add3(new T.SphereGeometry(rnd(0.1, 0.14), 16, 12), blue, small);
        b.position.set(Math.sin(a) * rnd(1.98, 2.08), ledge + 0.11, Math.cos(a) * 2.02);
      });

      join(small);

      // Candles on top of the cake
      var stripes = texture(64, 128, function (c, w, h) {
        c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
        c.strokeStyle = "#cf7896"; c.lineWidth = 13;
        for (var k = -2; k < 4; k++) { c.beginPath(); c.moveTo(-10, k * 64); c.lineTo(w + 10, k * 64 + 84); c.stroke(); }
      }, [1, 2]);
      stripes.colorSpace = T.SRGBColorSpace;
      var wax = new T.MeshPhysicalMaterial({ map: stripes, roughness: 0.42, clearcoat: 0.3 }), wickMat = new T.MeshStandardMaterial({ color: 0x1d1410, roughness: 1 });
      var flameTexture = texture(64, 128, function (c, w, h) {
        c.filter = "blur(2px)";
        [["rgba(255,120,20,.75)", 1], ["rgba(255,196,60,.95)", 0.76], ["#fffbe6", 0.46]].forEach(function (f) {
          var s = f[1], base = h * 0.88;
          c.fillStyle = f[0]; c.beginPath(); c.moveTo(w / 2, base - h * 0.8 * s);
          c.bezierCurveTo(w / 2 + w * 0.42 * s, base - h * 0.4 * s, w / 2 + w * 0.36 * s, base, w / 2, base);
          c.bezierCurveTo(w / 2 - w * 0.36 * s, base, w / 2 - w * 0.42 * s, base - h * 0.4 * s, w / 2, base - h * 0.8 * s);
          c.fill();
        });
        c.fillStyle = "rgba(70,120,255,.6)"; c.beginPath(); c.ellipse(w / 2, h * 0.86, w * 0.1, h * 0.04, 0, 0, 6.283); c.fill();
      });
      function soft(color, end) {
        return texture(64, 64, function (c) {
          var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
          g.addColorStop(0, color); g.addColorStop(1, end);
          c.fillStyle = g; c.fillRect(0, 0, 64, 64);
        });
      }
      flameTexture.colorSpace = T.SRGBColorSpace;
      var glowTexture = soft("rgba(255,205,140,.7)", "rgba(255,205,140,0)"), smokeTexture = soft("rgba(190,170,200,.5)", "rgba(190,170,200,0)");
      // The hot core inside the flame, added on top of it so the middle burns bright
      var coreTexture = soft("rgba(255,244,210,.95)", "rgba(255,210,150,0)");
      glowTexture.colorSpace = smokeTexture.colorSpace = coreTexture.colorSpace = T.SRGBColorSpace;
      function sprite(map, blending) { return new T.Sprite(new T.SpriteMaterial({ map: map, blending: blending || T.NormalBlending, transparent: true, depthWrite: false })); }

      var tall = 1.05;
      // A real candle isn't a plain tube: the sides taper a touch and the top has melted into a raised
      // rim with a shallow well around the wick. A lathe of this outline gives that in one piece.
      var candleGeo = new T.LatheGeometry(
        [V(0.001, 0), V(0.084, 0.01), V(0.079, 0.14), V(0.075, tall - 0.14), V(0.08, tall - 0.08),
         V(0.09, tall - 0.035), V(0.088, tall - 0.012), V(0.052, tall - 0.004), V(0.03, tall - 0.05), V(0.001, tall - 0.028)],
        28,
      );
      var sticks = candles.map(function (button, k) {
        var n = candles.length, angle = n === 1 ? 0 : (k / n) * Math.PI * 2 + (n % 2 ? Math.PI : Math.PI / n), radius = n === 1 ? 0 : 0.62;
        var g = new T.Group();
        g.position.set(Math.sin(angle) * radius, top - 0.04, Math.cos(angle) * radius);
        add3(candleGeo, wax, g);
        // The wick rises from the melted well, its burnt tip darkened by the flame
        add3(new T.CylinderGeometry(0.012, 0.014, 0.12, 8), wickMat, g).position.y = tall + 0.01;
        var glow = sprite(glowTexture), flame = sprite(flameTexture), core = sprite(coreTexture, T.AdditiveBlending);
        var light = new T.PointLight(0xffa64d, 0, 5, 1.8);
        flame.center.set(0.5, 0.12); core.center.set(0.5, 0.1);
        flame.position.y = tall + 0.05; core.position.y = tall + 0.05; glow.position.y = tall + 0.3; light.position.y = tall + 0.35;
        var smoke = [0, 1, 2, 3].map(function () { var s = sprite(smokeTexture); s.visible = false; g.add(s); return s; });
        g.add(glow, flame, core, light);
        world.add(g);
        return { button: button, group: g, flame: flame, core: core, glow: glow, light: light, smoke: smoke, lit: 1, outAt: 0, phase: rnd(0, 9) };
      });

      // Drag sideways to turn the cake
      var turn = 0, turnTo = 0, dragX = null;
      cake.addEventListener("pointerdown", function (e) { dragX = e.clientX; });
      addEventListener("pointermove", function (e) { if (dragX !== null) { turnTo += (e.clientX - dragX) * 0.011; dragX = e.clientX; } });
      ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function () { dragX = null; }); });

      // Many candles share about the same total light
      var share = Math.min(1, 2.6 / candles.length);
      var visible = false, looping = false, lastTime = 0, spot = new T.Vector3(), cw = 0, ch = 0;
      function frame3(now) {
        if (!visible) { looping = false; return; }
        var step = Math.min(0.05, (now - lastTime) / 1000), time = now / 1000;
        lastTime = now;
        if (cw !== cake.clientWidth || ch !== cake.clientHeight) {
          cw = cake.clientWidth; ch = cake.clientHeight;
          renderer.setSize(cw, ch, false);
          camera.aspect = cw / ch; camera.updateProjectionMatrix();
        }
        turn += (turnTo - turn) * Math.min(1, step * 7);
        world.rotation.y = turn + (reduce ? 0 : Math.sin(time * 0.35) * 0.22);
        var bend = reduce ? 0 : Math.max(0, 1 - (now - puffedAt) / 480);
        sticks.forEach(function (s) {
          var out = s.button.classList.contains("out");
          if (out && !s.outAt) s.outAt = now;
          if (!out) s.outAt = 0;
          s.lit += ((out ? 0 : 1) - s.lit) * Math.min(1, step * 12);
          var flick = reduce ? 1 : 1 + Math.sin(time * 9 + s.phase) * 0.06 + Math.sin(time * 23 + s.phase * 2) * 0.04;
          // A real flame dances sideways and bobs, not only grows and shrinks
          var sway = reduce ? 0 : Math.sin(time * 6 + s.phase) * 0.016 + Math.sin(time * 13 + s.phase * 2) * 0.008;
          var bob = reduce ? 0 : Math.sin(time * 7 + s.phase) * 0.012;
          s.flame.visible = s.lit > 0.03;
          s.flame.position.set(sway, tall + 0.05 + bob, 0);
          s.flame.scale.set(0.3 * s.lit, 0.62 * s.lit * flick * (1 - bend * 0.35), 1);
          s.flame.material.rotation = -bend * 0.9 + (reduce ? 0 : Math.sin(time * 5 + s.phase) * 0.04 + sway * 2.5);
          // The hot core sits inside the flame, smaller and brighter
          s.core.visible = s.lit > 0.05;
          s.core.position.set(sway * 0.9, tall + 0.04 + bob, 0);
          s.core.scale.setScalar((0.16 + 0.03 * flick) * s.lit);
          s.core.material.opacity = s.lit * (1 - bend * 0.5);
          s.glow.position.x = sway * 0.6;
          s.glow.scale.setScalar(1.7 * s.lit * flick + 0.001);
          s.glow.material.opacity = s.lit * share;
          s.light.position.set(sway, tall + 0.35 + bob, 0);
          s.light.intensity = 5.5 * s.lit * flick * share;
          s.smoke.forEach(function (puffOf, k) {
            var age = s.outAt ? (now - s.outAt) / 1000 - k * 0.22 : -1, alive = age > 0 && age < 2.2;
            puffOf.visible = alive;
            if (!alive) return;
            puffOf.position.set(Math.sin(age * 3 + k) * 0.1, tall + 0.15 + age * 0.75, 0);
            puffOf.scale.setScalar(0.18 + age * 0.35);
            puffOf.material.opacity = (1 - age / 2.2) * 0.55;
          });
        });
        var bright = sticks.reduce(function (sum, s) { return sum + s.lit; }, 0) / sticks.length;
        key.intensity = 120 + 140 * bright;
        scene.environmentIntensity = 0.35 + 0.4 * bright;
        renderer.render(scene, camera);
        // The real buttons follow the flames, so candles can be tapped or reached with a keyboard
        sticks.forEach(function (s) {
          spot.set(0, tall + 0.1, 0);
          s.group.localToWorld(spot).project(camera);
          s.button.style.left = (spot.x + 1) / 2 * cw + "px";
          s.button.style.top = (1 - spot.y) / 2 * ch + "px";
        });
        requestAnimationFrame(frame3);
      }
      cake.insertBefore(canvas, holder);
      var lost = false;
      canvas.addEventListener("webglcontextlost", function () {
        lost = true; visible = false; watcher.disconnect();
        canvas.remove(); cake.classList.remove("is-3d");
        candles.forEach(function (c) { c.style.left = c.style.top = ""; });
      });
      var watcher = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !looping) { looping = true; lastTime = performance.now(); requestAnimationFrame(frame3); }
      });
      // The graphics card prepares everything in the background first, so the first picture doesn't freeze the page
      cw = cake.clientWidth; ch = cake.clientHeight;
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch; camera.updateProjectionMatrix();
      return renderer.compileAsync(scene, camera).then(function () {
        if (lost) return;
        cake.classList.add("is-3d");
        watcher.observe(cake);
      });
    }
  });

  // ---------- Scratch cards: each in its own shape ----------
  var paw = d.createElement("img");
  paw.className = "paw"; paw.alt = "";
  if (d.querySelector(".scratch")) { paw.src = "/cute/paw.webp?v=${PICTURE_VERSION}"; d.body.appendChild(paw); }
  $$(".scratch").forEach(function (card) {
    var text = card.querySelector(".prize p"), canvas = card.querySelector("canvas"), wrap = card.closest(".scratch-wrap");
    var ticket = wrap.querySelector(".ticket-no"), result = wrap.querySelector(".scratch-note");
    var chosenShape = wrap.querySelector("[data-shape-choice]");
    if (!text || /^-?$/.test(text.textContent.trim())) { wrap.remove(); return; }
    if (!canvas) return;
    if (chosenShape) card.setAttribute("data-shape", chosenShape.textContent.trim());
    var outline = d.querySelector("#shape-" + CSS.escape(card.getAttribute("data-shape") || "") + " path");
    var c = canvas.getContext("2d", { willReadFrequently: true }), scratching = false, lastPoint = null, moves = 0, done = false, foil = 0;

    // Smaller text until it fits inside the shape
    function fitText() {
      var size = 22;
      do text.style.fontSize = size + "px"; while (--size >= 11 && text.offsetHeight > card.clientHeight * (outline ? 0.46 : 0.8));
    }
    function covered() {
      var data = c.getImageData(0, 0, canvas.width, canvas.height).data, n = 0;
      for (var i = 3; i < data.length; i += 4 * 24) if (data[i] > 128) n++;
      return n;
    }
    function paint() {
      var w = card.clientWidth, h = card.clientHeight;
      if (!w || done || moves) return;
      fitText();
      canvas.width = w * dpr; canvas.height = h * dpr;
      // Foil only inside the shape, so "half scratched" means half of what she can reach
      if (outline) { c.setTransform(w * dpr, 0, 0, h * dpr, 0, 0); c.clip(new Path2D(outline.getAttribute("d"))); }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Pearly foil that changes colour all the way round, with fine brushed lines and little hearts
      var tones = ["#d9a0b5", "#f0dde2", "#bfb3df", "#d9e4ee", "#aed2c2", "#efe2b8", "#d9a0b5"], g;
      if (c.createConicGradient) g = c.createConicGradient(0.6, w * 0.5, h * 0.45);
      else g = c.createLinearGradient(0, 0, w, h);
      tones.forEach(function (tone, i) { g.addColorStop(i / (tones.length - 1), tone); });
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      var i, x, y;
      for (i = 0; i < 260; i++) { c.fillStyle = "rgba(" + (i % 2 ? "255,255,255," : "190,80,140,") + rnd(0.03, 0.13) + ")"; c.fillRect(rnd(-w * 0.3, w), rnd(0, h), rnd(w * 0.2, w * 0.7), 0.7); }
      c.fillStyle = "rgba(255,255,255,.75)";
      for (y = 0; y < h + 22; y += 22) for (x = y / 22 % 2 ? 11 : 0; x < w + 22; x += 22) {
        c.beginPath(); c.moveTo(x, y + 5); c.bezierCurveTo(x - 9, y - 1, x - 5, y - 7, x, y - 3); c.bezierCurveTo(x + 5, y - 7, x + 9, y - 1, x, y + 5); c.fill();
      }
      c.fillStyle = "#8f1a4e"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "700 21px " + (getComputedStyle(ticket || d.body).fontFamily || "serif");
      c.fillText("Scratch kijiye", w / 2, h / 2);
      foil = covered();
    }
    var meter = $$(".scratch-hearts .art", wrap);
    function progress(part) { meter.forEach(function (heart, i) { heart.classList.toggle("full", part >= (i + 1) / 3 - 0.01); }); }
    function win() {
      if (done) return;
      done = true;
      progress(1); paw.classList.remove("show");
      card.classList.add("revealed");
      wrap.classList.add("won");
      canvas.tabIndex = -1;
      canvas.setAttribute("aria-hidden", "true");
      if (result) result.textContent = "Yeh tohfa aapka hua";
      var p = centerOf(card); confetti(p.x, p.y, 90); petals(p.x, p.y, 8);
    }
    function finishIfDone() {
      if (done || !foil) return;
      var off = 1 - covered() / foil;
      progress(off / 0.5);
      if (off >= 0.5) win();
    }
    /** Glitter falling from under her finger. */
    function dust(x, y) {
      for (var i = 0; i < (reduce ? 0 : 3); i++) add({ k: "s", x: x + rnd(-12, 12), y: y + rnd(-8, 8), vx: rnd(-1.3, 1.3), vy: rnd(-1.6, 0.6), g: 0.16, drag: 0.985, rot: 0, vr: 0, s: rnd(0.6, 1.8), c: pick(["#d9a0b5", "#bfb3df", "#deb964"]), life: rnd(28, 60), fade: 24 });
    }
    function scratch(e) {
      var r = canvas.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
      c.globalCompositeOperation = "destination-out";
      c.lineWidth = 42; c.lineCap = c.lineJoin = "round";
      c.beginPath(); c.moveTo((lastPoint || p).x, (lastPoint || p).y); c.lineTo(p.x + 0.1, p.y); c.stroke();
      lastPoint = p;
      dust(e.clientX, e.clientY);
      paw.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px) rotate(" + (moves % 12 < 6 ? -7 : 7) + "deg)";
      if (++moves % 12 === 0) finishIfDone();
    }
    canvas.addEventListener("pointerdown", function (e) { scratching = true; paw.classList.add("show"); lastPoint = null; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} scratch(e); });
    canvas.addEventListener("pointermove", function (e) { if (scratching) scratch(e); });
    ["pointerup", "pointercancel"].forEach(function (n) { canvas.addEventListener(n, function () { scratching = false; paw.classList.remove("show"); finishIfDone(); }); });
    // With a keyboard or screen reader: Enter shows the gift
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "button");
    canvas.setAttribute("aria-label", (ticket ? ticket.textContent.trim() + ". " : "") + "Scratch kijiye, ya Enter dabakar dekhiye");
    canvas.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); win(); } });
    paint();
    Promise.all(fontsAdded).then(function () { return d.fonts && d.fonts.ready; }).then(paint);
    addEventListener("resize", paint);
  });

  // ---------- Letter ----------
  feature("#letter", function (letter) {
    var env = letter.querySelector(".envelope");
    if (!env) { letter.classList.add("gone"); return; }
    function open() {
      if (letter.classList.contains("opened")) return;
      letter.classList.add("opened");
      var c = centerOf(env); petals(c.x, c.y, 10);
      setTimeout(function () { letter.classList.add("gone"); }, 1100);
    }
    env.addEventListener("click", open);
    env.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });

  // ---------- Finale ----------
  feature("#finale", function (finale) {
    var fired = false, again = finale.querySelector(".again");
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !fired) { fired = true; show(6); rain(60); }
    }, { threshold: 0.4 }).observe(finale);
    if (again) again.addEventListener("click", function () { show(8); rain(140); });
  });

  // ---------- Little moments ----------
  function element(tag, className, text) {
    var el = d.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    if (tag === "button") el.type = "button";
    return el;
  }
  /** Text kept in a hidden setting. Empty when it was deleted, cleared or set to "-". */
  function words(id) {
    var el = d.getElementById(id), value = el ? el.textContent.trim() : "";
    return value === "-" ? "" : value;
  }
  /** Makes something that isn't a button work like one, with a finger or a keyboard. */
  function pressable(el, label, run) {
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    if (label) el.setAttribute("aria-label", label);
    el.addEventListener("click", run);
    el.addEventListener("keydown", function (e) {
      if (e.target === el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); run(e); }
    });
  }

  /** One of the page's 3D pictures (see maalkin-art). */
  function sticker(name) {
    var picture = element("img", "art");
    picture.src = "/cute/" + name + ".webp?v=${PICTURE_VERSION}"; picture.alt = "";
    picture.setAttribute("aria-hidden", "true");
    return picture;
  }

  // A line that floats up and fades
  var whisperBox = element("p", "whisper"), whisperTimer = 0;
  whisperBox.setAttribute("role", "status");
  d.body.appendChild(whisperBox);
  function whisper(text) {
    clearTimeout(whisperTimer);
    whisperBox.classList.remove("show"); void whisperBox.offsetWidth;
    whisperBox.textContent = text;
    whisperBox.classList.add("show");
    whisperTimer = setTimeout(function () { whisperBox.classList.remove("show"); }, 3600);
  }

  // The note used by every popup
  var note = element("div", "note-pop"), noteCard = element("div", "note-card"), noteClose = element("button", "note-close", "×");
  var noteKicker = element("p", "note-kicker"), noteTitle = element("h3"), noteText = element("p", "note-text"), noteAction = element("button", "btn"), noteSticker = sticker("bow");
  noteClose.setAttribute("aria-label", "Band kijiye");
  noteTitle.id = "note-title";
  note.setAttribute("aria-labelledby", "note-title");
  [noteClose, noteSticker, noteKicker, noteTitle, noteText, noteAction].forEach(function (el) { noteCard.appendChild(el); });
  note.appendChild(noteCard);
  d.body.appendChild(note);
  var onNoteAction = null, noteDialog = dialog(note, noteAction);
  noteClose.addEventListener("click", noteDialog.close);
  note.addEventListener("click", function (e) { if (e.target === note) noteDialog.close(); });
  noteAction.addEventListener("click", function () {
    var run = onNoteAction;
    noteDialog.close();
    if (run) run();
  });
  function openNote(options) {
    noteSticker.src = "/cute/" + (options.sticker || "bow") + ".webp?v=${PICTURE_VERSION}";
    noteKicker.textContent = options.kicker || "";
    noteTitle.textContent = options.title || "";
    noteText.textContent = options.text || "";
    noteAction.textContent = options.action || "Band kijiye";
    onNoteAction = options.run || null;
    noteCard.classList.toggle("grand", !!options.grand);
    noteCard.scrollTop = 0;
    noteDialog.open(options.from);
  }

  // ---------- Text that arrives piece by piece ----------
  /** Wraps each word, or each letter, in a span that can be moved on its own. */
  function split(el, byLetter) {
    // Hindi letters join together, so only Latin text can be split into letters
    var letters = byLetter && !/[^\u0000-ɏ -⁯]/.test(el.textContent), n = 0;
    [].slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType !== 3) return;
      var out = d.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (piece) {
        if (!piece.trim()) { out.appendChild(d.createTextNode(piece)); return; }
        var word = element("span", letters ? "word" : "word bit");
        if (!letters) { word.textContent = piece; word.style.setProperty("--i", n++); }
        else piece.split("").forEach(function (letter) {
          var bit = element("span", "bit", letter);
          bit.style.setProperty("--i", n++);
          word.appendChild(bit);
        });
        out.appendChild(word);
      });
      node.replaceWith(out);
    });
  }
  if (!reduce) {
    $$(".head h2").forEach(function (h) { split(h, false); });
    $$(".hb").forEach(function (h) {
      // Screen readers should hear the words, not single letters
      h.setAttribute("aria-label", h.textContent.trim());
      split(h, true);
    });
  }

  // ---------- Her name: gold, and it answers a tap ----------
  feature(".hero .name", function (name) {
    var lines = words("compliments").split("|").map(function (s) { return s.trim(); }).filter(Boolean), at = 0;
    if (!lines.length) return;
    pressable(name, name.textContent.trim() + ". Tap karke taareef suniye", function (e) {
      var c = centerOf(name);
      petals(e.clientX || c.x, e.clientY || c.y, 16);
      name.classList.remove("glint"); void name.offsetWidth; name.classList.add("glint");
      whisper(lines[at++ % lines.length]);
    });
  });

  // ---------- Things that follow the scroll ----------
  feature("body", function () {
    var line = element("div", "progress"), rider = sticker("bear"), memories = $$(".memory"), queued = false, lastY = scrollY, speed = 0, easing = false;
    line.setAttribute("aria-hidden", "true");
    d.body.appendChild(line);
    rider.className = "art rider";
    d.body.appendChild(rider);
    var tracks = reduce ? [] : $$(".track").filter(function (t) { return t.getAnimations; });
    /** Tickers run faster while she scrolls, then calm down. */
    function easeTickers() {
      speed *= 0.94;
      tracks.forEach(function (t) { t.getAnimations().forEach(function (a) { a.playbackRate = 1 + Math.min(5, speed / 9); }); });
      easing = speed > 0.3;
      if (easing) requestAnimationFrame(easeTickers);
    }
    function update() {
      queued = false;
      var room = d.documentElement.scrollHeight - innerHeight;
      var part = room > 0 ? Math.max(0, Math.min(1, scrollY / room)) : 0;
      line.style.transform = "scaleX(" + part + ")";
      rider.style.transform = "translateX(" + (17 + part * (innerWidth - 34)) + "px) rotate(" + Math.sin(scrollY / 60) * 9 + "deg)";
      speed = Math.max(speed, Math.abs(scrollY - lastY));
      lastY = scrollY;
      if (tracks.length && !easing) { easing = true; requestAnimationFrame(easeTickers); }
      var boxes = memories.map(function (m) { return m.getBoundingClientRect(); });
      memories.forEach(function (m, i) {
        var mine = boxes[i], next = boxes[i + 1];
        m.style.setProperty("--back", next && !reduce ? Math.max(0, Math.min(1, (mine.bottom - next.top) / Math.max(1, mine.height))).toFixed(3) : 0);
      });
    }
    /** A card taller than the screen (long words, or a phone held sideways) scrolls normally, so it can all be read. */
    function measure() {
      memories.forEach(function (m, i) {
        m.style.setProperty("--n", i);
        m.classList.toggle("tall", m.offsetHeight > innerHeight * 0.86);
      });
      update();
    }
    addEventListener("resize", measure);
    measure();
    addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  });

  // Cards lean towards the mouse, with a moving shine
  if (!reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) $$(".wcard, .stat").forEach(function (card) {
    card.classList.add("leans");
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--lean-x", (0.5 - y) * 14 + "deg");
      card.style.setProperty("--lean-y", (x - 0.5) * 16 + "deg");
      card.style.setProperty("--shine-x", x * 100 + "%");
      card.style.setProperty("--shine-y", y * 100 + "%");
    });
    card.addEventListener("pointerleave", function () { card.style.setProperty("--lean-x", "0deg"); card.style.setProperty("--lean-y", "0deg"); });
  });

  // A ripple where a button is pressed
  if (!reduce) d.addEventListener("pointerdown", function (e) {
    var button = e.target.closest(".btn");
    if (!button) return;
    var r = button.getBoundingClientRect(), ripple = element("i", "ripple");
    ripple.setAttribute("aria-hidden", "true");
    ripple.style.left = e.clientX - r.left + "px";
    ripple.style.top = e.clientY - r.top + "px";
    button.appendChild(ripple);
    setTimeout(function () { ripple.remove(); }, 700);
  });

  // ---------- Counter tiles ----------
  $$(".stat").forEach(function (stat, i) {
    var fact = words("fact-" + (i + 1)), label = stat.querySelector("span"), number = stat.querySelector("b");
    if (!fact || !label || !number) return;
    pressable(stat, "", function () {
      stat.classList.remove("beat"); void stat.offsetWidth; stat.classList.add("beat");
      openNote({ from: stat, sticker: ["cupcake", "icecream", "donut", "heart"][i], kicker: label.textContent, title: number.textContent, text: fact, action: "Shukriya" });
    });
  });

  // ---------- Birthday Wrapped, played like a story ----------
  feature(".wrapped-row", function (row) {
    var cards = $$(".wcard", row), LENGTH = 5200;
    if (!cards.length) return;
    var view = element("div", "story"), bars = element("div", "story-bars"), stage = element("div", "story-stage");
    var back = element("button", "story-side story-back"), forward = element("button", "story-side story-forward"), close = element("button", "lb-close", "×");
    view.setAttribute("aria-label", "Birthday Wrapped");
    bars.setAttribute("aria-hidden", "true");
    back.setAttribute("aria-label", "Pichla");
    forward.setAttribute("aria-label", "Agla");
    close.setAttribute("aria-label", "Band kijiye");
    var fills = cards.map(function () { var bar = element("i"), fill = element("b"); bar.appendChild(fill); bars.appendChild(bar); return fill; });
    [stage, back, forward, bars, close].forEach(function (el) { view.appendChild(el); });
    d.body.appendChild(view);

    var index = 0, passed = 0, last = 0, held = false, heldAt = 0, running = false;
    var story = dialog(view, forward, function () { running = false; });
    function showCard(i) {
      index = i; passed = 0;
      var card = cards[i], look = getComputedStyle(card), copy = card.cloneNode(true);
      copy.className = "story-card";
      ["role", "tabindex", "aria-label", "style"].forEach(function (name) { copy.removeAttribute(name); });
      [].forEach.call(copy.children, function (el, n) { el.style.setProperty("--i", n); });
      view.style.backgroundImage = look.backgroundImage;
      view.style.backgroundColor = look.backgroundColor;
      view.style.color = look.color;
      stage.replaceChildren(copy);
      fills.forEach(function (fill, n) { fill.style.transform = "scaleX(" + (n < i || (reduce && n === i) ? 1 : 0) + ")"; });
    }
    function move(by) {
      if (index + by < 0) { showCard(0); return; }
      if (index + by < cards.length) { showCard(index + by); return; }
      story.close();
      confetti(W / 2, H * 0.6, 150);
    }
    function play(now) {
      if (!running) return;
      var step = Math.min(100, now - last);
      last = now;
      // Holding a finger down, or leaving the tab, pauses it
      if (!held && !d.hidden) passed += step;
      fills[index].style.transform = "scaleX(" + Math.min(1, passed / LENGTH) + ")";
      if (passed >= LENGTH) move(1);
      if (running) requestAnimationFrame(play);
    }
    function open(i, from) {
      showCard(i);
      story.open(from);
      held = false;
      if (reduce) return; // she moves on by herself
      running = true; last = performance.now();
      requestAnimationFrame(play);
    }
    [[back, -1], [forward, 1]].forEach(function (side) {
      side[0].addEventListener("pointerdown", function () { held = true; heldAt = performance.now(); });
      side[0].addEventListener("contextmenu", function (e) { e.preventDefault(); });
      side[0].addEventListener("click", function (e) {
        // Letting go after a long hold only continues the story (a keyboard press has no pointer to hold)
        if (e.detail && performance.now() - heldAt > 350) return;
        move(side[1]);
      });
    });
    ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function () { held = false; }); });
    view.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    });
    close.addEventListener("click", story.close);
    cards.forEach(function (card, i) {
      var title = card.querySelector("h3");
      pressable(card, "Story dekhiye" + (title ? ": " + title.textContent.trim() : ""), function () { open(i, card); });
    });
    var start = row.parentNode.querySelector(".story-start");
    if (start) start.addEventListener("click", function () { open(0, start); });
  });

  // ---------- "Open when…" letters ----------
  $$(".when-card").forEach(function (card, i) {
    var label = card.querySelector("[data-storyly-slot]");
    card.addEventListener("click", function () {
      card.classList.add("opened");
      var c = centerOf(card);
      petals(c.x, c.y, 10);
      openNote({ from: card, sticker: "teddy", kicker: "Sirf is pal ke liye", title: label ? label.textContent.trim() : "", text: words("when-" + (i + 1)), action: "Padh liya" });
    });
  });

  // ---------- Apology: each one read puts a piece of the heart back; then gold fills the cracks ----------
  feature("#sorry", function (section) {
    var pieces = $$(".piece", section), cards = $$(".sorry-card", section).map(function (card, i) {
      return { el: card, text: words("sorry-" + (i + 1)), label: card.querySelector("[data-storyly-slot]") };
    }).filter(function (card) {
      if (!card.text) card.el.parentNode.style.display = "none";
      return card.text;
    });
    function mend() {
      var read = cards.filter(function (card) { return card.el.classList.contains("read"); }).length;
      // With fewer than five apologies, each one brings back more than one piece
      var home = cards.length ? Math.round(read / cards.length * pieces.length) : pieces.length;
      pieces.forEach(function (piece, i) { piece.classList.toggle("home", i < home); });
      section.classList.toggle("mended", home === pieces.length);
    }
    // No petals, confetti or sparks in front of these words
    new IntersectionObserver(function (entries) {
      d.documentElement.classList.toggle("serious", entries[0].isIntersecting);
    }, { rootMargin: "-25% 0px -25% 0px" }).observe(section);
    var hint = section.querySelector(".sorry-hint");
    if (!cards.length && hint) hint.style.display = "none";
    cards.forEach(function (card) {
      card.el.addEventListener("click", function () {
        // No petals or confetti here: this part is serious
        openNote({
          from: card.el, sticker: "heart", kicker: "Dil se maafi", title: card.label ? card.label.textContent.trim() : "", text: card.text, action: "Padh liya",
        });
        if (card.el.classList.contains("read")) return;
        card.el.classList.add("read");
        mend();
      });
    });
    mend();
  });

  // ---------- Coupons: asks first, then tears ----------
  $$(".ticket").forEach(function (ticket) {
    var button = ticket.querySelector(".redeem"), title = ticket.querySelector("h3"), text = ticket.querySelector(".t-main p");
    if (!button) return;
    button.addEventListener("click", function () {
      if (ticket.classList.contains("redeemed")) {
        ticket.classList.remove("redeemed");
        button.textContent = "Redeem";
        return;
      }
      openNote({
        from: button, sticker: "gift", kicker: "Kya aap yeh coupon lena chahengi?", title: title ? title.textContent.trim() : "", text: text ? text.textContent.trim() : "",
        action: "Haan, yeh coupon lena hai",
        run: function () {
          ticket.classList.add("redeemed");
          button.textContent = "Undo";
          var c = centerOf(ticket);
          confetti(c.x, c.y, 60); petals(c.x, c.y, 8);
        },
      });
    });
  });

  // ---------- Live scenes: drawn by the phone's graphics chip, only while they can be seen ----------
  /**
   * Draws a moving picture over the whole of "place".
   *   watch    what must be on screen for it to run (normally place itself)
   *   setup    (gl) called each time it starts: loads its pictures
   *   frame    (set, gl, step) called for each picture: sends its numbers
   * It starts as she comes near, lowers its own detail on slow phones, and gives its memory back soon after she
   * has gone past. If it can't run, whatever is underneath simply stays.
   */
  function liveScene(place, source, options) {
    var VERTEX = "attribute vec2 aAt; varying vec2 vUv; void main() { vUv = aAt * 0.5 + 0.5; gl_Position = vec4(aAt, 0.0, 1.0); }";
    var START = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 vUv; uniform vec2 uSize; uniform float uTime;\n"
      + "float rand(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }\n";
    var canvas = null, gl = null, program = null, places = {}, near = false, looping = false, broken = false, detail = 1, slow = 0, frames = 0, last = 0, clock = 0, away = 0;
    function set(name, a, b) {
      if (!(name in places)) places[name] = gl.getUniformLocation(program, name);
      if (b === undefined) gl.uniform1f(places[name], a); else gl.uniform2f(places[name], a, b);
    }
    set.picture = function (name, unit) { gl.uniform1i(gl.getUniformLocation(program, name), unit); };
    function shader(kind, code) {
      var s = gl.createShader(kind);
      gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) || "shader");
      gl.attachShader(program, s);
    }
    function start() {
      if (canvas || broken) return;
      canvas = d.createElement("canvas");
      canvas.className = "live-scene";
      canvas.setAttribute("aria-hidden", "true");
      gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
      if (!gl) { broken = true; canvas = null; return; }
      try {
        program = gl.createProgram(); places = {};
        shader(gl.VERTEX_SHADER, VERTEX); shader(gl.FRAGMENT_SHADER, START + source.join("\n"));
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) || "program");
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var at = gl.getAttribLocation(program, "aAt");
        gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        if (options.setup) options.setup(gl, set);
      } catch (err) {
        console.warn("[page] a live scene can't run", err);
        broken = true; canvas = null;
        return;
      }
      var mine = canvas;
      canvas.addEventListener("webglcontextlost", function () { if (canvas === mine) { mine.remove(); canvas = null; place.classList.remove("is-live"); } });
      place.appendChild(canvas);
    }
    function stop() {
      if (!canvas || near) return;
      var ext = gl.getExtension("WEBGL_lose_context"), old = canvas;
      canvas = null;
      place.classList.remove("is-live");
      old.remove();
      if (ext) ext.loseContext();
    }
    function draw(now) {
      if (!near || !canvas) { looping = false; return; }
      requestAnimationFrame(draw);
      if (options.ready && !options.ready()) return;
      var step = Math.min(0.05, Math.max(0, (now - last) / 1000)), gap = now - last;
      last = now; clock += reduce ? 0 : step;
      // Too slow for a while: draw fewer pixels
      frames++; if (gap > 26) slow++;
      if (frames >= 45) { if (slow > 25 && detail > 0.45) detail *= 0.78; frames = slow = 0; }
      var sharp = Math.min(dpr, 1.5) * detail * (options.detail || 1), w = Math.max(2, Math.round(place.clientWidth * sharp)), h = Math.max(2, Math.round(place.clientHeight * sharp));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      set("uSize", w, h); set("uTime", clock % 3600);
      options.frame(set, gl, step);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      place.classList.add("is-live");
    }
    new IntersectionObserver(function (entries) {
      near = entries[0].isIntersecting;
      clearTimeout(away);
      if (!near) { away = setTimeout(stop, 6000); return; }
      start();
      if (canvas && !looping) { looping = true; last = performance.now(); requestAnimationFrame(draw); }
    }, { rootMargin: "160px 0px" }).observe(options.watch || place);
  }
  /** Sends a picture to a live scene. */
  function scenePicture(gl, unit, image, smooth) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
  }
  /** A photo that may be used in a live scene, or nothing if its website doesn't allow that. */
  function scenePhoto(url, done) {
    var image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = function () { done(image); };
    image.src = url;
  }

  // ---------- Apology: rain on a misted window. A finger wipes the mist away, and it slowly comes back ----------
  feature("#sorry .bg img", function (photo) {
    var section = photo.closest("section"), bg = photo.parentNode;
    var picture = null, shape = 1, wiped = d.createElement("canvas"), pen = wiped.getContext("2d"), pressed = false, from = null, changed = true;
    wiped.width = 128; wiped.height = 256;
    pen.fillStyle = "#000"; pen.fillRect(0, 0, 128, 256);
    /** Soft evening lights beyond the glass, painted here. */
    function evening() {
      var c = d.createElement("canvas").getContext("2d"), sky = c.createLinearGradient(0, 0, 0, 1024);
      c.canvas.width = c.canvas.height = 1024;
      sky.addColorStop(0, "#9c90cc"); sky.addColorStop(0.45, "#c4a3cb"); sky.addColorStop(0.75, "#dcb0c0"); sky.addColorStop(1, "#e6c9b0");
      c.fillStyle = sky; c.fillRect(0, 0, 1024, 1024);
      for (var i = 0; i < 64; i++) {
        var x = rnd(0, 1024), y = 1024 - Math.pow(Math.random(), 1.3) * 960, r = rnd(14, 58), tone = pick(["255,240,190", "255,150,195", "255,255,255", "190,165,255", "160,225,255"]);
        var glow = c.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, "rgba(" + tone + ",.5)"); glow.addColorStop(0.86, "rgba(" + tone + ",.72)"); glow.addColorStop(1, "rgba(" + tone + ",0)");
        c.fillStyle = glow;
        if (i % 4) { c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); continue; }
        c.save(); c.translate(x, y); c.scale(r / 17, r / 17);
        c.beginPath(); c.moveTo(0, 15); c.bezierCurveTo(-26, -2, -15, -22, 0, -9); c.bezierCurveTo(15, -22, 26, -2, 0, 15);
        c.fillStyle = "rgba(" + tone + ",.6)"; c.fill(); c.restore();
      }
      return c.canvas;
    }
    function rainOn(image) {
      shape = (image.naturalWidth || image.width) / (image.naturalHeight || image.height);
      // A square whose sides are powers of two, so it can be blurred quickly
      picture = d.createElement("canvas");
      picture.width = picture.height = 1024;
      picture.getContext("2d").drawImage(image, 0, 0, 1024, 1024);
      liveScene(bg, [
        "uniform sampler2D uPhoto, uWiped; uniform float uShape;",
        // Both kinds of drop return: how far they bend the view (xy), how much of a drop is here (z), wiped glass (w)
        "vec4 resting(vec2 p) {",
        "  vec2 q = p * 30.0, id = floor(q), at = vec2(rand(id), rand(id + 7.3)) * 0.5 + 0.25, off = fract(q) - at;",
        "  float life = fract(uTime * 0.04 + rand(id + 3.1));",
        "  float size = mix(0.1, 0.27, rand(id + 1.7)) * smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.7, life) * step(0.4, rand(id + 9.0));",
        "  float drop = smoothstep(size, size * 0.3, length(off)) * step(0.001, size);",
        "  return vec4(off * drop * 0.22, drop, 0.0);",
        "}",
        "vec4 running(vec2 p, float many, float pace) {",
        "  float column = floor(p.x * many), own = rand(vec2(column, many)), tall = many * 0.17;",
        "  float y = p.y * tall + uTime * pace * (0.5 + own) + own * 17.0;",
        "  vec2 id = vec2(column, floor(y)), cell = vec2(fract(p.x * many), fract(y));",
        "  float r = rand(id), here = step(0.3, r);",
        "  float x = 0.32 + 0.36 * rand(id + 4.0) + sin(p.y * 17.0 + r * 30.0) * 0.08 + sin(p.y * 43.0 + own * 9.0) * 0.025;",
        // Real drops stick, then slip
        "  float stick = 0.2 + 0.1 * sin(uTime * (0.6 + r) + r * 20.0 + 0.6 * sin(uTime * 1.3));",
        "  vec2 off = vec2((cell.x - x) / many, (cell.y - stick) / tall);",
        "  float size = mix(0.011, 0.02, r) * 7.0 / many, above = cell.y - stick;",
        "  float drop = smoothstep(size, size * 0.25, length(off * vec2(1.0, 0.78))) * here;",
        "  float trail = smoothstep(size * 0.9, size * 0.15, abs(off.x)) * smoothstep(0.0, 0.03, above) * smoothstep(0.75, 0.1, above) * here;",
        "  vec2 left = vec2(off.x, (fract(p.y * 38.0) - 0.5) / 38.0);",
        "  float bead = smoothstep(size * 0.46, size * 0.1, length(left)) * trail;",
        "  return vec4(off * drop * 8.0 + left * bead * 8.0, max(drop, bead), trail);",
        "}",
        "vec2 fit(vec2 uv) {",
        "  float screen = uSize.x / uSize.y;",
        "  vec2 scale = screen > uShape ? vec2(1.0, uShape / screen) : vec2(screen / uShape, 1.0);",
        "  return (uv - 0.5) * scale * 0.94 + 0.5;",
        "}",
        "void main() {",
        "  vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / uSize.y;",
        "  vec4 small = resting(p), big = running(p, 7.0, 0.1), more = running(p + 3.7, 13.0, 0.08);",
        "  vec2 bend = small.xy + big.xy + more.xy * 0.8;",
        "  float drop = clamp(small.z + big.z + more.z, 0.0, 1.0), clear = clamp(max(texture2D(uWiped, vUv).r, max(big.w, more.w)), 0.0, 1.0);",
        "  float sharp = max(drop, clear);",
        "  vec3 view = texture2D(uPhoto, fit(vUv - bend), mix(5.0, 0.0, sharp)).rgb;",
        "  vec3 mist = view * 0.62 + vec3(0.27, 0.24, 0.29);",
        "  vec3 c = mix(mist, view * 1.02, sharp);",
        "  c += drop * smoothstep(0.01, 0.09, bend.y) * vec3(0.5, 0.46, 0.42);",
        "  c *= 1.0 - drop * smoothstep(0.0, 0.1, -bend.y) * 0.3;",
        "  gl_FragColor = vec4(c, 1.0);",
        "}",
      ], {
        watch: section,
        detail: 0.85,
        setup: function (gl, set) {
          scenePicture(gl, 0, picture, true); set.picture("uPhoto", 0);
          scenePicture(gl, 1, wiped, false); set.picture("uWiped", 1);
        },
        frame: function (set, gl, step) {
          set("uShape", shape);
          pen.fillStyle = "rgba(0,0,0," + Math.max(0.004, step * 0.3) + ")";
          if (!pressed && changed) pen.fillRect(0, 0, 128, 256);
          gl.activeTexture(gl.TEXTURE1);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wiped);
        },
      });
    }
    if (/^https:/.test(photo.src)) scenePhoto(photo.src, rainOn); else rainOn(evening());
    function wipe(e) {
      var x = e.clientX / innerWidth * 128, y = e.clientY / innerHeight * 256;
      pen.lineCap = pen.lineJoin = "round";
      [[26, 0.25], [17, 0.4], [10, 0.8]].forEach(function (s) {
        pen.strokeStyle = "rgba(255,255,255," + s[1] + ")"; pen.lineWidth = s[0];
        pen.beginPath(); pen.moveTo((from || { x: x }).x, (from || { y: y }).y); pen.lineTo(x + 0.1, y); pen.stroke();
      });
      from = { x: x, y: y }; changed = true;
    }
    // Only while pressed: the mouse passing over it does nothing
    section.addEventListener("pointerdown", function (e) { if (!e.target.closest("button")) { pressed = true; from = null; wipe(e); } });
    addEventListener("pointermove", function (e) { if (pressed) wipe(e); }, { passive: true });
    ["pointerup", "pointercancel"].forEach(function (type) { addEventListener(type, function () { pressed = false; }); });
  });

  // ---------- The moon on the night she was born ----------
  /** How far round the Moon had gone: 0 new, 90 first half, 180 full, 270 last half (Meeus, Astronomical Algorithms). */
  function moonAt(time) {
    var t = (time / 864e5 + 2440587.5 - 2451545) / 36525, rad = Math.PI / 180;
    var D = 297.8501921 + 445267.1114034 * t, M = 357.5291092 + 35999.0502909 * t, N = 134.9633964 + 477198.8675055 * t;
    function s(x) { return Math.sin(x * rad); }
    var angle = 180 - D - 6.289 * s(N) + 2.1 * s(M) - 1.274 * s(2 * D - N) - 0.658 * s(2 * D) - 0.214 * s(2 * N) - 0.11 * s(D);
    return { round: ((180 - angle) % 360 + 360) % 360, lit: (1 + Math.cos(angle * rad)) / 2 };
  }
  feature(".moon", function (place) {
    var section = place.closest("section"), facts = section.querySelector(".moon-facts");
    if (!birthday) { section.remove(); return; }
    // Nine at night in India, on the date itself
    var moon = moonAt(Date.UTC(birthday.getFullYear(), birthday.getMonth(), birthday.getDate(), 15, 30)), r = moon.round;
    var name = r < 8 || r > 352 ? "Amavasya ki raat" : r < 82 ? "Badhta hua patla chaand" : r < 98 ? "Badhta hua aadha chaand" : r < 172 ? "Poornima ki taraf badhta chaand"
      : r <= 188 ? "Poornima ka poora chaand" : r < 262 ? "Poornima ke baad ka chaand" : r < 278 ? "Ghatta hua aadha chaand" : "Ghatta hua patla chaand";
    if (facts) facts.textContent = name + " · " + Math.round(moon.lit * 100) + "% roshan";
    var shownFor = 0, seen = false;
    new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) seen = true; }, { threshold: 0.45 }).observe(place);
      liveScene(place, [
        "uniform float uRound;",
        // A soft round dent with a raised rim
        "float dent(vec2 p, vec2 at, float size) { float d = length(p - at) / size; return smoothstep(1.0, 0.6, d) - 0.6 * smoothstep(1.35, 1.05, d) * smoothstep(0.85, 1.05, d); }",
        "void main() {",
        "  vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / min(uSize.x, uSize.y) / 0.39;",
        "  float z = sqrt(max(0.0, 1.0 - dot(p, p))), a = radians(uRound);",
        "  vec3 n = normalize(vec3(p, z + 0.001));",
        "  float dents = dent(p, vec2(-0.66, 0.4), 0.17) + dent(p, vec2(0.7, 0.28), 0.13) + dent(p, vec2(0.46, -0.64), 0.17) + dent(p, vec2(-0.42, -0.68), 0.13) + dent(p, vec2(-0.8, -0.2), 0.1) + dent(p, vec2(0.02, -0.82), 0.09);",
        "  float light = smoothstep(-0.14, 0.42, dot(n, vec3(sin(a), 0.0, -cos(a))));",
        "  vec3 day = mix(vec3(0.82, 0.63, 0.46), vec3(0.95, 0.86, 0.67), smoothstep(0.0, 0.75, z)) * (1.0 - 0.1 * dents);",
        // The side in shadow is soft violet, never black
        "  vec3 night = mix(vec3(0.4, 0.35, 0.58), vec3(0.54, 0.48, 0.71), z) * (1.0 - 0.07 * dents);",
        "  vec3 c = mix(night, day, light) + vec3(0.07, 0.06, 0.04) * smoothstep(0.55, 1.0, dot(n, normalize(vec3(-0.45, 0.6, 0.75))));",
        "  gl_FragColor = vec4(c, 1.0);",
        "}",
      ], {
        frame: function (set, gl, step) {
          // Goes through its phases from new moon, and stops at that night's
          if (seen) shownFor += step;
          var k = reduce ? 1 : Math.min(1, shownFor / 5);
          set("uRound", r * (1 - Math.pow(1 - k, 3)));
        },
      });
  });

  // ---------- The weather of her heart: the whole sky changes to what she feels ----------
  var heartWeather = "";
  feature(".sky-window", function (place) {
    var section = place.closest("section"), says = section.querySelector(".sky-words"), buttons = $$(".sky-choices button", section), booth = section.querySelector(".booth-open");
    var SKIES = {
      //        sun, cloud, night, rain, storm
      sun:    [1, 0.16, 0, 0, 0],
      clouds: [0.42, 0.66, 0, 0, 0],
      rain:   [0, 0.92, 0.16, 0.75, 0],
      storm:  [0, 1, 0.5, 1, 1],
      moon:   [0, 0.22, 1, 0, 0],
    };
    var now = SKIES.clouds.slice(), goal = now.slice(), flash = 0, nextFlash = 2, time = 0, picked = "";
    buttons.forEach(function (button) {
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", function () {
        picked = button.getAttribute("data-sky");
        goal = SKIES[picked] || SKIES.clouds;
        nextFlash = time + 1.6;
        heartWeather = button.textContent.trim().replace(/\s+/g, " ");
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === button)); });
        if (says) {
          says.textContent = words("sky-" + picked);
          says.classList.remove("arrive"); void says.offsetWidth; says.classList.add("arrive");
        }
      });
    });
    if (booth) {
      // The camera belongs to the website around this page, which asks her first
      if (parent === window) { booth.hidden = true; var about = section.querySelector(".booth-note"); if (about) about.hidden = true; }
      booth.addEventListener("click", function () { parent.postMessage({ type: "storyly:booth", mood: picked }, "*"); });
    }
    liveScene(place, [
      "uniform float uSun, uCloud, uNight, uRain, uStorm, uFlash;",
      "float noise(vec2 p) {",
      "  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);",
      "  return mix(mix(rand(i), rand(i + vec2(1.0, 0.0)), f.x), mix(rand(i + vec2(0.0, 1.0)), rand(i + vec2(1.0, 1.0)), f.x), f.y);",
      "}",
      "float puffs(vec2 p) {",
      "  float sum = 0.0, part = 0.5;",
      "  for (int i = 0; i < 5; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 4.7; part *= 0.5; }",
      "  return sum / 0.97;",
      "}",
      "void main() {",
      "  vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / uSize.y, lamp = vec2(min(0.16, 0.22 * uSize.x / uSize.y), 0.2);",
      "  float high = vUv.y, far = length(p - lamp);",
      "  vec3 grey = mix(vec3(0.86, 0.75, 0.81), vec3(0.56, 0.67, 0.85), high);",
      "  vec3 day = mix(vec3(0.93, 0.79, 0.77), vec3(0.47, 0.68, 0.86), smoothstep(0.0, 0.85, high));",
      "  vec3 night = mix(vec3(0.8, 0.56, 0.86), vec3(0.28, 0.23, 0.58), smoothstep(0.0, 0.8, high));",
      "  vec3 sky = mix(mix(grey, day, uSun), night, uNight * (1.0 - 0.4 * uRain));",
      "  float clearNight = uNight * (1.0 - uRain);",
      "  vec2 cell = floor(p * 70.0);",
      "  float star = step(0.955, rand(cell)) * smoothstep(0.24, 0.0, length(fract(p * 70.0) - 0.5)) * (0.5 + 0.5 * sin(uTime * (0.8 + rand(cell + 3.0)) + rand(cell) * 40.0));",
      "  sky += star * clearNight * smoothstep(0.1, 0.5, high);",
      "  sky += vec3(1.0, 0.74, 0.4) * uSun * (0.0022 / (far * far + 0.006));",
      "  sky += vec3(0.72, 0.74, 0.95) * clearNight * (smoothstep(0.075, 0.068, far) * (0.82 + 0.3 * noise(p * 60.0)) + 0.006 / (far * far + 0.02));",
      // Clouds lit from where the sun or moon is. They get smaller towards the horizon
      "  float slant = 1.0 / (high * 0.85 + 0.3);",
      "  vec2 q = vec2(p.x * slant * 1.15, slant * 1.9) + vec2(uTime * (0.022 + 0.05 * uStorm), uTime * 0.01);",
      "  float swirl = puffs(q * 0.8 + uTime * 0.012);",
      "  vec2 at = q + swirl * 0.8, toward = normalize(vec2(lamp.x - p.x, p.y - lamp.y) + 0.001) * 0.2;",
      "  float thick = puffs(at), beyond = puffs(at + toward);",
      "  float cover = smoothstep(mix(0.66, 0.2, uCloud), mix(0.86, 0.56, uCloud), thick);",
      "  float light = clamp((thick - beyond) * 4.0 + 0.5, 0.0, 1.0);",
      "  vec3 dark = mix(vec3(0.71, 0.66, 0.8), vec3(0.87, 0.74, 0.79), uSun) * (1.0 - 0.14 * uRain) * (1.0 - 0.2 * uStorm);",
      "  vec3 bright = mix(vec3(0.88, 0.85, 0.9), vec3(0.97, 0.92, 0.88), uSun) * (1.0 - 0.12 * uRain);",
      "  dark *= 1.0 - 0.35 * uNight; bright = mix(bright, vec3(0.86, 0.74, 0.98), uNight);",
      "  vec3 cloud = mix(dark, bright, light);",
      "  cloud += uFlash * vec3(0.4, 0.36, 0.5) * (0.35 + light) * smoothstep(0.9, 0.0, length(p - vec2(-0.1, 0.26)));",
      "  vec3 c = mix(sky, cloud, cover * 0.96);",
      "  c += vec3(1.0, 0.8, 0.5) * uSun * exp(-far * 5.0) * 0.1;",
      "  for (int i = 0; i < 3; i++) {",
      "    float layer = float(i);",
      "    vec2 w = vec2(p.x + p.y * 0.12 * (1.0 + uStorm), p.y) * vec2(34.0 + layer * 24.0, 1.5 + layer * 0.5);",
      "    w.y += uTime * (3.4 - layer * 0.5) + rand(vec2(floor(w.x), layer)) * 9.0;",
      "    vec2 in1 = fract(w);",
      "    float drop = smoothstep(0.09, 0.0, abs(in1.x - 0.5)) * smoothstep(0.0, 0.1, in1.y) * smoothstep(0.42, 0.14, in1.y) * step(0.62, rand(floor(w) + layer));",
      "    c += drop * uRain * (0.42 - layer * 0.08);",
      "  }",
      "  c *= 0.95 + 0.05 * smoothstep(0.9, 0.2, length(p));",
      "  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(0.94)), 1.0);",
      "}",
    ], {
      detail: 0.7,
      frame: function (set, gl, step) {
        time += step;
        var pace = reduce ? 1 : 1 - Math.exp(-step * 1.5);
        now.forEach(function (value, i) { now[i] = value + (goal[i] - value) * pace; });
        // Soft and well apart, as quick bright flashes can harm some people. None with reduced motion
        if (!reduce && goal[4] && time > nextFlash) { flash = rnd(0.5, 0.8); nextFlash = time + rnd(3.5, 6.5); }
        flash *= Math.exp(-step * 3.2);
        ["uSun", "uCloud", "uNight", "uRain", "uStorm"].forEach(function (name, i) { set(name, now[i]); });
        set("uFlash", flash);
      },
    });
  });

  // ---------- Her reply: everything she chose to fill in, sent by the website around this page ----------
  // That website first shows her exactly what will be emailed and to whom, and she can leave anything out.
  feature(".wish-form", function (form) {
    var note = form.querySelector('[role="status"]'), extra = form.querySelector(".reply-extra"), photo = form.querySelector(".reply-photo"), waiting = false, photoMood = "", wishText = "";
    if (parent === window && photo) photo.hidden = true;
    function texts(selector, root) { return $$(selector, root).map(function (el) { return el.textContent.trim(); }).filter(Boolean).join(", "); }
    function collect() {
      var answers = [];
      function put(question, answer) { if (answer) answers.push({ question: question, answer: answer }); }
      put("Dil ka mausam", heartWeather);
      $$("textarea", form).forEach(function (box) {
        var label = form.querySelector('label[for="' + box.id + '"]');
        put(label ? label.textContent.trim() : "Jawab", box.value.trim());
      });
      put("Chune hue coupons", texts(".ticket.redeemed h3"));
      put("Khole hue tohfe", texts(".scratch-wrap.won .prize p"));
      put("Chakhi hui chocolates", $$("[data-tasted]").map(function (b) { return b.getAttribute("data-tasted"); }).join(", "));
      put("Teddy ko mile hug", hugs ? String(hugs) : "");
      var hidden = $$(".secret"), found = $$(".secret.found").length;
      put("Chhupe hue dil mile", found ? found + " / " + hidden.length : "");
      return answers;
    }
    if (photo) photo.addEventListener("click", function () { parent.postMessage({ type: "storyly:booth", mood: "" }, "*"); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (waiting) return;
      var answers = collect();
      if (!answers.length && !photoMood) { note.textContent = "Jo mann ho, likhiye. Ek jawab bhi kaafi hai."; return; }
      if (parent === window) { note.textContent = "Jawab sirf asli link se bheja ja sakta hai."; return; }
      waiting = true;
      note.textContent = "";
      var boxes = $$("textarea", form);
      wishText = boxes.length ? boxes[boxes.length - 1].value.trim() : "";
      parent.postMessage({ type: "storyly:reply", answers: answers }, "*");
    });
    addEventListener("message", function (e) {
      if (e.source !== parent || !e.data) return;
      if (e.data.type === "storyly:booth-result") {
        photoMood = String(e.data.mood || "").slice(0, 40);
        if (extra) extra.textContent = "Aapki photo jud gayi hai. Mood: " + photoMood;
        return;
      }
      if (e.data.type !== "storyly:reply-result" || !waiting) return;
      waiting = false;
      if (e.data.cancelled) return;
      note.textContent = e.data.message || (e.data.ok ? "" : "Jawab nahi ja paaya. Thodi der baad phir try kijiye.");
      if (!e.data.ok) return;
      form.classList.add("sent");
      photoMood = "";
      lanterns(wishText);
    });
  });

  /** After her reply is sent: paper lanterns rise into a violet evening, the nearest one carrying her wish. */
  function lanterns(wish) {
    if (reduce) return;
    var canvas = element("canvas", "lanterns"), c = canvas.getContext("2d"), began = performance.now(), LENGTH = 15000;
    canvas.setAttribute("aria-hidden", "true");
    canvas.width = W * dpr; canvas.height = H * dpr;
    d.body.appendChild(canvas);
    var all = [], line = wish.length > 34 ? wish.slice(0, 33) + "…" : wish;
    for (var i = 0; i < 34; i++) all.push({ x: rnd(0, 1), size: rnd(0.012, 0.05), wait: rnd(0, 5), pace: rnd(0.8, 1.25), sway: rnd(0, 6.3) });
    all.sort(function (a, b) { return a.size - b.size; });
    all.push({ x: 0.5, size: Math.min(0.1, 62 / Math.max(1, H)), wait: 1.2, pace: 0.85, sway: 0, hers: true });
    function lantern(l, t) {
      var age = t - l.wait;
      if (age < 0) return;
      var s = l.size * H, travel = age * (0.05 + l.size * 1.1) * l.pace, y = H * (1.12 - travel), x = l.x * W + Math.sin(age * 0.6 + l.sway) * s * 0.7;
      if (y < -s * 3) return;
      var flicker = 0.86 + 0.14 * Math.sin(age * 7 + l.sway * 3) * Math.sin(age * 3.1 + l.sway);
      c.save();
      c.translate(x, y);
      c.rotate(Math.sin(age * 0.8 + l.sway) * 0.05);
      var glow = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 3.4);
      glow.addColorStop(0, "rgba(255,176,82," + 0.42 * flicker + ")"); glow.addColorStop(1, "rgba(255,120,180,0)");
      c.fillStyle = glow; c.fillRect(-s * 3.4, -s * 3.4, s * 6.8, s * 6.8);
      var paper = c.createRadialGradient(0, s * 0.85, s * 0.05, 0, s * 0.3, s * 1.9);
      paper.addColorStop(0, "#fffbe0"); paper.addColorStop(0.28, "#ffd9a8"); paper.addColorStop(0.7, "#ff86b3"); paper.addColorStop(1, "#b5448a");
      c.globalAlpha = flicker;
      c.fillStyle = paper;
      c.beginPath();
      c.moveTo(-s * 0.62, s);
      c.bezierCurveTo(-s * 0.95, s * 0.1, -s * 1.08, -s * 0.9, -s * 0.72, -s * 1.18);
      c.quadraticCurveTo(0, -s * 1.5, s * 0.72, -s * 1.18);
      c.bezierCurveTo(s * 1.08, -s * 0.9, s * 0.95, s * 0.1, s * 0.62, s);
      c.quadraticCurveTo(0, s * 1.16, -s * 0.62, s);
      c.fill();
      c.globalAlpha = 0.22; c.strokeStyle = "#7a2410"; c.lineWidth = Math.max(0.5, s * 0.018);
      [-0.42, 0, 0.42].forEach(function (k) { c.beginPath(); c.moveTo(k * s, -s * 1.28); c.quadraticCurveTo(k * s * 1.55, 0, k * s * 0.9, s * 1.05); c.stroke(); });
      c.restore();
      if (l.hers && line) {
        c.save();
        c.translate(x, y - s * 0.2);
        c.fillStyle = "#5a1508"; c.textAlign = "center"; c.textBaseline = "middle";
        var font = getComputedStyle(d.documentElement).getPropertyValue("--hand") || "serif", part = "", rows = [];
        c.font = "italic 600 " + Math.round(s * 0.25) + "px " + font;
        line.split(/\s+/).forEach(function (word) {
          if (part && c.measureText(part + " " + word).width > s * 1.55) { rows.push(part); part = word; } else part = part ? part + " " + word : word;
        });
        rows.push(part);
        rows.slice(0, 4).forEach(function (row, i, shownRows) { c.fillText(row, 0, (i - (shownRows.length - 1) / 2) * s * 0.34, s * 1.65); });
        c.restore();
      }
    }
    requestAnimationFrame(function draw(now) {
      var t = now - began;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      var seen = Math.min(1, t / 1400, (LENGTH - t) / 2200);
      if (seen <= 0 && t > 1500) { canvas.remove(); return; }
      c.globalAlpha = 1;
      c.fillStyle = "rgba(92,66,168," + Math.max(0, seen) * 0.86 + ")"; c.fillRect(0, 0, W, H);
      canvas.style.opacity = Math.max(0, seen);
      all.forEach(function (l) { lantern(l, t / 1000); });
      requestAnimationFrame(draw);
    });
  }

  // ---------- Teddy: real plush fur, made of many see-through layers. It hugs, waves, blinks and looks at her ----------
  var hugs = 0;
  feature("#teddy", function (section) {
    var stage = section.querySelector(".teddy-stage"), says = section.querySelector(".hugs"), hugButton = section.querySelector(".teddy-hug"), waveButton = section.querySelector(".teddy-wave");
    var lines = words("teddy-lines").split("|").map(function (s) { return s.trim(); }).filter(Boolean);
    var hugUntil = 0, waveUntil = 0, dragX = null, moved = 0, turnTo = 0, lookX = 0, lookY = 0;
    function hug() {
      hugs++;
      hugUntil = performance.now() + 2300; waveUntil = 0; turnTo = 0;
      var c = centerOf(stage);
      hearts(c.x, c.y, 16);
      if (says) says.textContent = hugs + (hugs === 1 ? " hug mila" : " hugs mile");
      if (lines.length) whisper(lines[(hugs - 1) % lines.length]);
    }
    if (hugButton) hugButton.addEventListener("click", hug);
    if (waveButton) waveButton.addEventListener("click", function () { hugUntil = 0; waveUntil = performance.now() + 3200; turnTo = 0; });
    if (!stage) return;
    stage.addEventListener("pointerdown", function (e) { dragX = e.clientX; moved = 0; });
    addEventListener("pointermove", function (e) {
      lookX = e.clientX / innerWidth * 2 - 1; lookY = e.clientY / innerHeight * 2 - 1;
      if (dragX === null) return;
      moved += Math.abs(e.clientX - dragX);
      turnTo += (e.clientX - dragX) * 0.012; dragX = e.clientX;
    }, { passive: true });
    ["pointerup", "pointercancel"].forEach(function (type) { addEventListener(type, function () { dragX = null; }); });
    stage.addEventListener("click", function () { if (moved < 8) hug(); });

    var building = false;
    function prepare() {
      if (building || !shown(stage) || (navigator.connection && navigator.connection.saveData)) return;
      building = true;
      near.disconnect();
      import("https://cdn.jsdelivr.net/npm/three@0.178.0/build/three.module.min.js")
        .then(build)
        .catch(function (err) { console.warn("[page] showing the drawn teddy", err); });
    }
    var near = new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) prepare(); }, { rootMargin: "500px 0px" });
    function soon() {
      near.observe(stage);
      setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(prepare, { timeout: 1200 }); else prepare(); }, 1400);
    }
    if (d.documentElement.classList.contains("begun")) soon(); else afterOpening.push(soon);

    function build(T) {
      var LAYERS = Math.min(innerWidth, innerHeight) < 700 ? 26 : 34;
      var canvas = d.createElement("canvas"), sharp = Math.min(dpr, 1.75);
      canvas.setAttribute("aria-hidden", "true");
      var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(sharp);
      var scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 40), world = new T.Group();
      scene.add(world);
      var lamp = new T.DirectionalLight(0xfff2e2, 2.6);
      lamp.position.set(-4, 7, 7);
      scene.add(lamp, new T.HemisphereLight(0xffffff, 0xffb3cf, 1.9));

      var time = { value: 0 }, blush = { value: 0.5 }, furs = [];
      var FUR = [0.85, 0.665, 0.48], CREAM = [0.97, 0.89, 0.76], INNER = [0.87, 0.7, 0.59];
      function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
      function mixed(a, b, k) { return a.map(function (v, i) { return v + (b[i] - v) * k; }); }
      // The face, on a ball of size 1: how far it comes forward (a snout, soft cheeks, and hollows for the eyes)
      var HEAD_AT = [0, 0.8, 0.06], HEAD_SIZE = [1.07, 0.95, 0.93];
      function faceShape(x, y) {
        var side = Math.abs(x), low = y + 0.25, cheek = y + 0.3, socket = y - 0.09;
        return 0.36 * Math.exp(-(x * x * 6.2 + low * low * 10.5)) - 0.07 * Math.exp(-((side - 0.38) * (side - 0.38) + socket * socket) * 28) + 0.055 * Math.exp(-((side - 0.54) * (side - 0.54) + cheek * cheek) * 9);
      }
      /** The front of the face at x, y, and "out" more. */
      function onFace(x, y, out) {
        var a = x / HEAD_SIZE[0], b = (y - HEAD_AT[1]) / HEAD_SIZE[1], z = Math.sqrt(Math.max(0, 1 - a * a - b * b));
        return new T.Vector3(x, y, HEAD_AT[2] + HEAD_SIZE[2] * (z + faceShape(a, b) * smooth(0.1, 0.6, z)) + (out || 0));
      }
      /**
       * Plush fur, in see-through layers.
       * parts: [where, size, colour, length of its fur, turn, look]. look can have:
       *   detail  how finely it is made, [around, down]
       *   form    (point) changes its shape, on a ball of size 1
       *   paint   (x, y, z) gives [colour, length] at a point of that ball
       */
      function fur(parts, parent, isHead) {
        var position = [], normal = [], tone = [], long = [], index = [];
        parts.forEach(function (part) {
          var look = part[5] || {}, detail = look.detail || [32, 24], ball = new T.SphereGeometry(1, detail[0], detail[1]), first = position.length / 3, i, spot = new T.Vector3();
          var p = ball.attributes.position;
          for (i = 0; i < p.count; i++) {
            var painted = look.paint ? look.paint(p.getX(i), p.getY(i), p.getZ(i)) : [part[2], part[3]];
            tone.push(painted[0][0], painted[0][1], painted[0][2]); long.push(painted[1]);
            if (look.form) { spot.fromBufferAttribute(p, i); look.form(spot); p.setXYZ(i, spot.x, spot.y, spot.z); }
          }
          if (look.form) ball.computeVertexNormals();
          ball.applyMatrix4(new T.Matrix4().compose(new T.Vector3().fromArray(part[0]), new T.Quaternion().setFromEuler(new T.Euler(0, 0, part[4] || 0)), new T.Vector3().fromArray(part[1])));
          var n = ball.attributes.normal;
          for (i = 0; i < p.count; i++) {
            position.push(p.getX(i), p.getY(i), p.getZ(i)); normal.push(n.getX(i), n.getY(i), n.getZ(i));
          }
          for (i = 0; i < ball.index.count; i++) index.push(first + ball.index.getX(i));
          ball.dispose();
        });
        var all = new T.InstancedBufferGeometry(), layer = [];
        // Each layer is a little further out than the one before it
        for (var k = 0; k < LAYERS; k++) layer.push(k / (LAYERS - 1));
        all.setAttribute("position", new T.Float32BufferAttribute(position, 3));
        all.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
        all.setAttribute("aTone", new T.Float32BufferAttribute(tone, 3));
        all.setAttribute("aLong", new T.Float32BufferAttribute(long, 1));
        all.setAttribute("aLayer", new T.InstancedBufferAttribute(new Float32Array(layer), 1));
        all.setIndex(index);
        all.instanceCount = LAYERS;
        var mesh = new T.Mesh(all, new T.ShaderMaterial({
          uniforms: { uTime: time, uBlush: parent === head ? blush : { value: 0 }, uHead: { value: isHead ? 1 : 0 } },
          vertexShader: [
            "attribute float aLayer, aLong; attribute vec3 aTone; uniform float uTime;",
            "varying vec3 vBase, vTone, vTurned, vEye; varying float vHigh, vLong;",
            "void main() {",
            "  vBase = position; vTone = aTone; vHigh = aLayer; vLong = aLong;",
            // Which way the hairs lean changes slowly over the body, like stroked plush. They also hang and move a little
            "  vec3 lean = sin(position.yzx * 4.3 + vec3(0.4, 2.1, 4.0)) * 0.6 + sin(position.zxy * 9.7 + vec3(1.7, 0.2, 3.1)) * 0.4;",
            "  lean = (lean - normal * dot(lean, normal)) * 0.55 + vec3(sin(uTime * 1.6 + position.y * 2.5) * 0.08, -0.42, 0.0);",
            "  vec3 p = position + normal * aLong * aLayer * (1.0 - 0.18 * aLayer) + lean * aLong * aLayer * aLayer;",
            "  vTurned = normalMatrix * normal;",
            "  vec4 seen = modelViewMatrix * vec4(p, 1.0);",
            "  vEye = -seen.xyz;",
            "  gl_Position = projectionMatrix * seen;",
            "}"].join("\n"),
          fragmentShader: [
            "uniform float uBlush, uHead; varying vec3 vBase, vTone, vTurned, vEye; varying float vHigh, vLong;",
            "vec3 chance(vec3 p) {",
            "  p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33);",
            "  return fract((p.xxy + p.yxx) * p.zyx);",
            "}",
            "const mat3 TURN = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);",
            "void main() {",
            // Hairs gather into tufts whose tips come together
            "  vec3 w = TURN * vBase * 9.0 + sin(vBase.yzx * 7.0) * 0.55 + sin(vBase.zxy * 17.0) * 0.22, tuft = chance(floor(w) + 17.0);",
            "  vec3 off = fract(w) - 0.5 - (tuft - 0.5) * 0.4;",
            "  float gather = vHigh * 0.36;",
            "  vec3 q = (TURN * vBase + off / 9.0 * (gather / (1.0 - gather))) * 38.0 + sin(vBase.zxy * 31.0) * 0.3, own = chance(floor(q) + 40.0);",
            "  float tall = mix(0.66, 1.0, own.x) * mix(0.84, 1.0, tuft.x), up = vHigh / tall;",
            "  if (vHigh > 0.001) {",
            "    if (up > 1.0) discard;",
            "    if (length(fract(q) - 0.5 - (own - 0.5) * 0.34) > mix(0.84, 0.28, up)) discard;",
            "  }",
            // Each hair and each tuft faces its own way, so they also show from the front. Short pile is smoother
            "  float rough = smoothstep(0.03, 0.14, vLong);",
            "  vec3 n = normalize(normalize(vTurned) + (own - 0.5) * mix(0.25, 0.62, rough) + (tuft - 0.5) * 0.42 * rough);",
            "  vec3 eye = normalize(vEye), key = normalize(vec3(-0.45, 0.75, 0.6));",
            "  float light = dot(n, key) * 0.5 + 0.5, facing = max(dot(normalize(vTurned), eye), 0.0);",
            "  vec3 colour = vTone * (0.9 + 0.18 * own.y) * (0.94 + 0.12 * tuft.y);",
            "  vec3 side = vec3(abs(vBase.x), vBase.yz) - vec3(0.62, 0.56, 0.78);",
            "  colour = mix(colour, vec3(0.86, 0.5, 0.52) * (0.8 + 0.3 * own.y), uHead * uBlush * 0.62 * exp(-dot(side, side) * 13.0));",
            // Dark at the roots and between tufts, lighter at the tips
            "  float gap = smoothstep(0.35, 0.75, length(off)) * (1.0 - vHigh * 0.5) * rough;",
            "  colour *= mix(vec3(0.62, 0.52, 0.47), vec3(1.1, 1.08, 1.04), pow(vHigh, 0.8)) * (1.0 - 0.16 * gap);",
            "  colour *= mix(vec3(0.7, 0.58, 0.56), vec3(1.16, 1.13, 1.07), smoothstep(0.08, 0.95, light));",
            // The head and the arms shade the body under them
            "  colour *= mix(1.0, 0.72, (1.0 - uHead) * smoothstep(-0.45, 0.2, vBase.y) * step(abs(vBase.x), 0.62));",
            "  colour += vec3(0.95, 0.82, 0.68) * pow(1.0 - facing, 2.8) * 0.2 * vHigh * (0.35 + light);",
            "  gl_FragColor = vec4(colour, 1.0);",
            "}"].join("\n"),
        }));
        mesh.frustumCulled = false;
        furs.push(all);
        parent.add(mesh);
      }
      /** Fewer layers, still spread over the whole length of the fur. */
      function thinner(count) {
        furs.forEach(function (all) {
          var layer = all.attributes.aLayer;
          for (var k = 0; k < count; k++) layer.setX(k, k / (count - 1));
          layer.needsUpdate = true;
          all.instanceCount = count;
        });
      }
      function solid(geometry, material, place, size, parent) {
        var m = new T.Mesh(geometry, material);
        m.position.fromArray(place);
        if (size) m.scale.fromArray(size);
        parent.add(m);
        return m;
      }
      var ballShape = new T.SphereGeometry(1, 28, 20);
      var thread = new T.MeshPhongMaterial({ color: 0x3b241d, shininess: 12, specular: 0x4a342c });
      var satin = new T.MeshPhongMaterial({ color: 0xcf8aa5, shininess: 40, specular: 0x99747f });
      function tube(points, size) { return new T.TubeGeometry(new T.CatmullRomCurve3(points), 28, size, 7); }

      // A pear-shaped body whose tummy gets paler towards its middle, and feet with flat soles
      var parts = [[[0, -0.8, -0.02], [0.96, 1.06, 0.82], FUR, 0.17, 0, {
        detail: [52, 38],
        form: function (v) {
          var k = smooth(-0.35, 1, v.y);
          v.x *= 1 - 0.3 * k; v.z *= 1 - 0.22 * k;
          if (v.z > 0) v.z += 0.1 * Math.exp(-(v.x * v.x + (v.y + 0.2) * (v.y + 0.2)) * 3);
        },
        paint: function (x, y, z) { return [mixed(FUR, CREAM, 0.75 * smooth(0.75, 0.3, Math.sqrt(x * x + (y + 0.1) * (y + 0.1) * 0.64)) * smooth(0, 0.4, z)), 0.17]; },
      }]];
      [-1, 1].forEach(function (side) {
        parts.push([[side * 0.66, -1.5, 0.5], [0.43, 0.43, 0.64], FUR, 0.15, 0, {
          detail: [40, 30],
          form: function (v) { if (v.z > 0.66) v.z = 0.66 + (v.z - 0.66) * 0.22; },
          paint: function (x, y, z) { return [FUR, 0.15 - 0.11 * smooth(0.74, 0.9, z)]; },
        }]);
      });
      fur(parts, world);

      // Suede soles with stitching and a little paw print
      var suede = d.createElement("canvas"), pen = suede.getContext("2d");
      suede.width = suede.height = 256;
      pen.fillStyle = "#d9ac8c"; pen.beginPath(); pen.arc(128, 128, 126, 0, 6.283); pen.fill();
      for (var speck = 0; speck < 1500; speck++) { pen.fillStyle = speck % 2 ? "rgba(255,236,214,.12)" : "rgba(110,66,40,.1)"; pen.fillRect(rnd(0, 256), rnd(0, 256), 2, 2); }
      pen.globalCompositeOperation = "source-atop";
      pen.strokeStyle = "#7d5a43"; pen.lineWidth = 4; pen.setLineDash([13, 9]); pen.lineCap = "round";
      pen.beginPath(); pen.arc(128, 128, 104, 0, 6.283); pen.stroke();
      pen.fillStyle = "#966c54";
      [[128, 158, 43, 34], [80, 106, 14, 19], [111, 84, 14, 19], [145, 84, 14, 19], [176, 106, 14, 19]].forEach(function (o) { pen.beginPath(); pen.ellipse(o[0], o[1], o[2], o[3], 0, 0, 6.283); pen.fill(); });
      var suedeMap = new T.CanvasTexture(suede);
      suedeMap.colorSpace = T.SRGBColorSpace;
      var soleShape = new T.SphereGeometry(1, 36, 16), flat = soleShape.attributes.position;
      // The picture is laid straight onto the front
      for (var s = 0; s < flat.count; s++) soleShape.attributes.uv.setXY(s, flat.getX(s) * 0.5 + 0.5, flat.getY(s) * 0.5 + 0.5);
      var soleCloth = new T.MeshLambertMaterial({ map: suedeMap });
      [-1, 1].forEach(function (side) { solid(soleShape, soleCloth, [side * 0.66, -1.48, 0.99], [0.29, 0.32, 0.055], world); });

      var head = new T.Group();
      head.position.set(0, 0.04, 0.04);
      world.add(head);
      // One smooth face: the pale short pile of the snout fades into the longer coat
      var headParts = [[HEAD_AT, HEAD_SIZE, FUR, 0.18, 0, {
        detail: [84, 60],
        form: function (v) { if (v.z > 0) v.z += faceShape(v.x, v.y) * smooth(0.1, 0.6, v.z); v.x *= 1 - 0.07 * smooth(0.2, 1, v.y); },
        paint: function (x, y, z) {
          var front = smooth(0.2, 0.5, z), snout = x * x * 6.2 + (y + 0.27) * (y + 0.27) * 10.5, side = Math.abs(x) - 0.38, socket = y - 0.09;
          return [mixed(FUR, CREAM, smooth(1.25, 0.7, snout) * front), 0.18 - 0.125 * smooth(1.7, 0.6, snout) * front - 0.11 * Math.exp(-(side * side + socket * socket) * 20) * front];
        },
      }]];
      [-1, 1].forEach(function (side) {
        headParts.push([[side * 0.77, 1.5, -0.02], [0.4, 0.39, 0.24], FUR, 0.13, side * -0.25, {
          detail: [40, 30],
          form: function (v) { if (v.z > 0) v.z -= 0.85 * Math.exp(-(v.x * v.x + v.y * v.y) * 2.4); },
          paint: function (x, y, z) { var k = z > 0.05 ? smooth(0.82, 0.5, Math.sqrt(x * x + y * y)) : 0; return [mixed(FUR, INNER, k), 0.13 - 0.09 * k]; },
        }]);
      });
      fur(headParts, head, true);

      // Brown glass eyes
      var glass = new T.SphereGeometry(1, 40, 30), gp = glass.attributes.position, glassTones = [];
      for (var g = 0; g < gp.count; g++) {
        var reach = Math.sqrt(gp.getX(g) * gp.getX(g) + gp.getY(g) * gp.getY(g)), ring = gp.getZ(g) > 0 && reach > 0.62 && reach < 0.93 ? Math.sin((reach - 0.62) / 0.31 * Math.PI) * (gp.getY(g) < 0 ? 1 : 0.5) : 0;
        glassTones.push(0.008 + ring * 0.2, 0.004 + ring * 0.075, 0.004 + ring * 0.02);
      }
      glass.setAttribute("color", new T.Float32BufferAttribute(glassTones, 3));
      var glassLook = new T.MeshPhongMaterial({ vertexColors: true, shininess: 220, specular: 0xffffff }), white = new T.MeshBasicMaterial({ color: 0xffffff });
      var eyes = [-0.4, 0.4].map(function (x) {
        var eye = solid(glass, glassLook, onFace(x, 0.88, 0.06).toArray(), [0.145, 0.155, 0.105], head);
        eye.rotation.y = x * 0.4;
        solid(ballShape, white, [-0.27, 0.4, 0.84], [0.24, 0.25, 0.14], eye);
        solid(ballShape, new T.MeshBasicMaterial({ color: 0xc9a58c }), [0.27, -0.34, 0.86], [0.09, 0.09, 0.06], eye);
        return eye;
      });
      // An embroidered nose, in rows of thread, and a stitched smile
      var nose = new T.SphereGeometry(1, 80, 40), np = nose.attributes.position;
      for (var e = 0; e < np.count; e++) np.setXYZ(e, np.getX(e) * (0.76 + 0.32 * np.getY(e)), np.getY(e), np.getZ(e) * (1 + 0.07 * Math.cos(np.getX(e) * 46)));
      nose.computeVertexNormals();
      // The wide side goes at the top
      solid(nose, new T.MeshPhongMaterial({ color: 0x472c24, shininess: 26, specular: 0x7a5a4c }), onFace(0, 0.69, 0.07).toArray(), [0.19, 0.125, 0.07], head).rotation.x = -0.16;
      var mouthY = 0.45;
      solid(tube([onFace(0, 0.58, 0.07), onFace(0, 0.51, 0.07), onFace(0, mouthY, 0.07)], 0.0145), thread, [0, 0, 0], null, head);
      [-1, 1].forEach(function (side) {
        solid(tube([onFace(0, mouthY, 0.07), onFace(side * 0.065, mouthY - 0.05, 0.07), onFace(side * 0.145, mouthY - 0.046, 0.07), onFace(side * 0.205, mouthY + 0.016, 0.07), onFace(side * 0.22, mouthY + 0.05, 0.07)], 0.0145), thread, [0, 0, 0], null, head);
      });
      // A satin ribbon at the neck
      var ribbon = new T.Group();
      ribbon.position.set(0, -0.14, 1.0); ribbon.rotation.set(0.12, 0, 0.03);
      world.add(ribbon);
      [-1, 1].forEach(function (side) {
        var loop = new T.SphereGeometry(1, 40, 28), lp = loop.attributes.position;
        for (var i = 0; i < lp.count; i++) {
          // Narrow and pleated at the knot, full at the end
          var along = (lp.getX(i) + 1) / 2, full = 0.35 + 0.75 * Math.sqrt(along);
          lp.setXYZ(i, lp.getX(i), lp.getY(i) * full, lp.getZ(i) * full + Math.cos(lp.getY(i) / (along + 0.2) * 5) * 0.16 * Math.exp(-along * 3));
        }
        loop.computeVertexNormals();
        var bow = solid(loop, satin, [side * 0.21, 0.02, 0], [0.2, 0.125, 0.085], ribbon);
        bow.rotation.set(0, side < 0 ? Math.PI : 0, side * 0.17);
        solid(ballShape, satin, [side * 0.09, -0.17, -0.03], [0.05, 0.16, 0.02], ribbon).rotation.z = side * 0.42;
      });
      solid(ballShape, satin, [0, 0, 0.06], [0.062, 0.075, 0.06], ribbon);

      var arms = [-1, 1].map(function (side) {
        var arm = new T.Group();
        arm.position.set(side * 0.74, -0.24, 0.26);
        world.add(arm);
        // A little fuller towards the paw
        fur([[[0, -0.44, 0], [0.28, 0.6, 0.28], FUR, 0.15, 0, {
          detail: [36, 28],
          form: function (v) { var k = (1 - v.y) / 2; v.x *= 0.84 + 0.26 * k; v.z *= 0.84 + 0.26 * k; },
        }]], arm, true);
        return { group: arm, side: side };
      });

      // The heart it holds, with her name
      function heartLine(a) {
        var s = Math.sin(a);
        return [s * s * s * 0.76, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) / 16 * 0.72];
      }
      /** How high a cloth stretched over the heart would be blown up, worked out on a small grid. */
      function cushion() {
        var N = 64, R = 0.9, edge = [], inside = [], high = new Float32Array(N * N), most = 0, i, j, k;
        for (i = 0; i < 120; i++) edge.push(heartLine(i / 120 * 6.28319));
        for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
          var x = -R + 2 * R * i / (N - 1), y = -R + 2 * R * j / (N - 1), odd = false;
          for (k = 0; k < 120; k++) {
            var a = edge[k], b = edge[(k + 119) % 120];
            if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd;
          }
          inside.push(odd);
        }
        for (var round = 0; round < 260; round++) for (j = 1; j < N - 1; j++) for (i = 1; i < N - 1; i++) {
          k = j * N + i;
          if (inside[k]) high[k] += 1.8 * ((high[k - 1] + high[k + 1] + high[k - N] + high[k + N] + 1) / 4 - high[k]);
        }
        for (k = 0; k < high.length; k++) most = Math.max(most, high[k]);
        function height(x, y) {
          var a = (x + R) / (2 * R) * (N - 1), b = (y + R) / (2 * R) * (N - 1), i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j, k = j * N + i;
          return Math.sqrt(Math.max(0, (high[k] * (1 - p) + high[k + 1] * p) * (1 - q) + (high[k + N] * (1 - p) + high[k + N + 1] * p) * q) / most);
        }
        var STEPS = 96, RINGS = 26, position = [], uv = [], index = [];
        [1, -1].forEach(function (side) {
          var first = position.length / 3;
          for (var r = 0; r <= RINGS; r++) for (var n = 0; n < STEPS; n++) {
            var out = 1 - Math.pow(1 - r / RINGS, 1.7), at = heartLine(n / STEPS * 6.28319), px = at[0] * out, py = at[1] * out;
            position.push(px, py, r === RINGS ? 0 : side * 0.3 * height(px, py));
            uv.push(px / 1.6 + 0.5, py / 1.6 + 0.5);
          }
          for (r = 0; r < RINGS; r++) for (n = 0; n < STEPS; n++) {
            // The outline runs clockwise
            var one = first + r * STEPS + n, two = first + r * STEPS + (n + 1) % STEPS, three = one + STEPS, four = two + STEPS;
            if (side > 0) index.push(one, two, three, two, four, three); else index.push(one, three, two, two, three, four);
          }
        });
        var made = new T.BufferGeometry();
        made.setAttribute("position", new T.Float32BufferAttribute(position, 3));
        made.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
        made.setIndex(index);
        made.computeVertexNormals();
        return made;
      }
      var love = new T.Group();
      love.position.set(0, -0.93, 0.98);
      world.add(love);
      var tag = d.createElement("canvas"), label = null;
      tag.width = tag.height = 1024;
      function writeName() {
        var c = tag.getContext("2d"), name = (d.querySelector(".hero [data-storyly-recipient]") || { textContent: "" }).textContent.trim(), size = 190, i;
        var family = getComputedStyle(d.documentElement).getPropertyValue("--script").trim() || "cursive";
        c.fillStyle = "#b04369"; c.fillRect(0, 0, 1024, 1024);
        // The nap of the velvet
        for (i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? "rgba(255,190,212,.07)" : "rgba(80,10,40,.07)"; c.fillRect(rnd(0, 1024), rnd(0, 1024), 2, rnd(3, 9)); }
        do { size -= 4; c.font = size + "px " + family; } while (size > 40 && c.measureText(name).width > 500);
        c.textAlign = "center"; c.textBaseline = "middle";
        c.lineJoin = "round"; c.lineWidth = 7; c.strokeStyle = "rgba(110,24,62,.6)"; c.strokeText(name, 512, 472);
        c.fillStyle = "#fff6f2"; c.fillText(name, 512, 468);
        if (label) label.needsUpdate = true;
      }
      writeName();
      label = new T.CanvasTexture(tag);
      label.colorSpace = T.SRGBColorSpace;
      label.anisotropy = 4;
      solid(cushion(), new T.MeshPhysicalMaterial({ map: label, roughness: 0.75, sheen: 0.7, sheenColor: 0xe596b1, sheenRoughness: 0.5 }), [0, 0, 0], null, love);
      // A piped edge
      var piping = [];
      for (var turnAt = 0; turnAt <= 90; turnAt++) { var rim = heartLine(turnAt / 90 * 6.28319); piping.push(new T.Vector3(rim[0], rim[1], 0)); }
      solid(new T.TubeGeometry(new T.CatmullRomCurve3(piping), 220, 0.021, 8), satin, [0, 0, 0], null, love);
      Promise.all(fontsAdded).then(function () { return d.fonts && d.fonts.load("100px " + getComputedStyle(d.documentElement).getPropertyValue("--script"), "A"); }).then(writeName, function () {});

      var visible = false, looping = false, last = 0, clock = 0, width = 0, height = 0, squeeze = 0, hello = 0, turn = 0, lx = 0, ly = 0, slow = 0, frames = 0, greeted = false;
      function fit() {
        if (width === stage.clientWidth && height === stage.clientHeight) return;
        width = stage.clientWidth; height = stage.clientHeight;
        renderer.setSize(width, height, false);
        camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix();
      }
      function draw(now) {
        if (!visible) { looping = false; return; }
        requestAnimationFrame(draw);
        var gap = now - last, step = Math.min(0.05, Math.max(0, gap / 1000));
        last = now; clock += reduce ? 0 : step;
        // On a slow phone: fewer layers and pixels
        frames++; if (gap > 26) slow++;
        if (frames >= 50) {
          if (slow > 28 && sharp > 1) { sharp = Math.max(1, sharp * 0.8); renderer.setPixelRatio(sharp); width = 0; }
          else if (slow > 28 && LAYERS > 16) { LAYERS = Math.max(16, LAYERS - 6); thinner(LAYERS); }
          frames = slow = 0;
        }
        fit();
        var soft = reduce ? 1 : Math.min(1, step * 6);
        squeeze += ((now < hugUntil ? 1 : 0) - squeeze) * soft;
        hello += ((now < waveUntil ? 1 : 0) - hello) * soft;
        turn += (turnTo - turn) * Math.min(1, step * 7);
        lx += (lookX - lx) * Math.min(1, step * 4); ly += (lookY - ly) * Math.min(1, step * 4);
        time.value = clock;
        blush.value = 0.5 + squeeze * 0.5;
        var breath = Math.sin(clock * 1.9), blink = !reduce && clock % 3.7 < 0.14 ? 0.1 : 1;
        world.rotation.y = turn + Math.sin(clock * 0.5) * 0.12;
        world.rotation.z = Math.sin(clock * 2.6) * 0.04 * squeeze;
        world.scale.set(1 + squeeze * 0.05, 1 + breath * 0.008 - squeeze * 0.04, 1 + squeeze * 0.05);
        head.rotation.set(ly * 0.12 + squeeze * 0.14, lx * 0.3, Math.sin(clock * 0.9) * 0.06 + squeeze * 0.2 - hello * 0.12);
        eyes.forEach(function (eye) { eye.scale.y = 0.155 * Math.min(blink, 1 - squeeze * 0.84); });
        arms.forEach(function (arm) {
          var wave = arm.side < 0 ? hello : 0;
          arm.group.rotation.set((-1.2 - squeeze * 0.1) * (1 - wave) - wave * 0.15, 0, arm.side * (0.08 - squeeze * 0.2) * (1 - wave) + wave * (-2.45 + Math.sin(clock * 10) * 0.28));
        });
        love.scale.setScalar(1 + Math.max(0, Math.sin(clock * 5)) * 0.035 * (1 + squeeze));
        camera.position.set(0, 0.75, 10.4 - squeeze * 0.9);
        camera.lookAt(0, 0.12, 0);
        renderer.render(scene, camera);
      }
      var lost = false, watcher = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (entries[0].intersectionRatio > 0.5 && !greeted) { greeted = true; waveUntil = performance.now() + 3200; }
        if (visible && !looping) { looping = true; last = performance.now(); requestAnimationFrame(draw); }
      }, { threshold: [0, 0.55] });
      canvas.addEventListener("webglcontextlost", function () {
        lost = true; visible = false;
        watcher.disconnect(); canvas.remove(); stage.classList.remove("is-3d");
      });
      stage.appendChild(canvas);
      fit();
      return renderer.compileAsync(scene, camera).then(function () {
        if (lost) return;
        stage.classList.add("is-3d");
        watcher.observe(stage);
      });
    }
  });

  // ---------- Chocolates: the lid lifts, and each one is eaten in three bites ----------
  feature(".choco-box", function (box) {
    var section = box.closest("section"), lid = box.querySelector(".choco-lid"), says = section.querySelector(".choco-note"), more = section.querySelector(".choco-more"), busy = false;
    var tasted = [];
    var all = $$(".choco", box).map(function (button, i) { return { button: button, text: words("choco-" + (i + 1)) }; }).filter(function (c) {
      if (!c.text) c.button.style.visibility = "hidden";
      return c.text;
    });
    function left() { return all.filter(function (c) { return !c.button.classList.contains("eaten"); }).length; }
    function count() {
      if (says) says.textContent = left() === all.length ? "" : left() ? left() + " chocolates baaki hain" : "Poora dabba khatam! Umeed hai aapko pasand aaya.";
      if (more) more.hidden = left() > 0 || !all.length;
    }
    function openBox() {
      if (box.classList.contains("open")) return;
      box.classList.add("open");
      var c = centerOf(box);
      hearts(c.x, c.y, 14);
      if (all.length) setTimeout(function () { all[0].button.focus({ preventScroll: true }); }, 60);
    }
    if (lid) lid.addEventListener("click", openBox); else openBox();

    function svg(name, values) {
      var el = d.createElementNS("http://www.w3.org/2000/svg", name);
      for (var key in values) el.setAttribute(key, values[key]);
      return el;
    }
    // Each bite is a row of tooth marks: [x, y, size]
    var BITES = [[[104, 30, 17], [88, 18, 15], [110, 50, 14]], [[92, 56, 22], [72, 36, 20], [54, 18, 18], [100, 82, 18]], [[50, 50, 24], [66, 72, 24], [34, 30, 18], [82, 96, 18]]];
    all.forEach(function (choco, i) {
      var button = choco.button, top = button.querySelector(".choco-top");
      button.addEventListener("click", function () {
        if (busy || button.classList.contains("eaten")) return;
        busy = true;
        var mask = svg("mask", { id: "bites-" + i, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 120, height: 120 });
        mask.appendChild(svg("rect", { width: 120, height: 120, fill: "#fff" }));
        top.parentNode.insertBefore(mask, top);
        top.setAttribute("mask", "url(#bites-" + i + ")");
        button.classList.add("biting");
        function bite(n) {
          BITES[n].forEach(function (b) { mask.appendChild(svg("circle", { cx: b[0], cy: b[1], r: b[2], fill: "#000" })); });
          var c = centerOf(button);
          for (var k = 0; k < (reduce ? 0 : 7); k++) add({ k: "c", x: c.x + rnd(-12, 16), y: c.y + rnd(-14, 8), vx: rnd(-2, 2.4), vy: rnd(-3, 0), g: 0.24, drag: 0.985, rot: rnd(0, 6), vr: rnd(-0.2, 0.2), s: rnd(3, 7), c: pick(["#5b2f1e", "#8a5138", "#42200f", "#b27449"]), life: rnd(40, 70), fade: 20 });
        }
        [0, 1, 2].forEach(function (n) { setTimeout(function () { bite(n); }, reduce ? 0 : 260 + n * 340); });
        setTimeout(function () {
          busy = false;
          button.classList.remove("biting"); button.classList.add("eaten");
          button.setAttribute("aria-label", button.getAttribute("data-name") + " kha li");
          mask.remove(); top.removeAttribute("mask");
          // Kept when the box is filled again, for her reply
          if (tasted.indexOf(button.getAttribute("data-name")) < 0) tasted.push(button.getAttribute("data-name"));
          box.setAttribute("data-tasted", tasted.join(", "));
          count();
          var done = !left();
          openNote({
            from: button, sticker: "bar", kicker: "Chocolate ke andar se", title: button.getAttribute("data-name"), text: choco.text, action: "Bahut meethi thi",
            run: function () { var c = centerOf(box); if (done) confetti(c.x, c.y, 130); else hearts(c.x, c.y, 8); },
          });
        }, reduce ? 60 : 1300);
      });
    });
    if (more) more.addEventListener("click", function () {
      all.forEach(function (c) {
        c.button.classList.remove("eaten");
        c.button.setAttribute("aria-label", c.button.getAttribute("data-name") + " khaiye");
      });
      count();
      if (all.length) all[0].button.focus({ preventScroll: true });
    });
    count();
  });

  // ---------- Balloons ----------
  $$(".pop").forEach(function (balloon, i) {
    var text = words("pop-" + (i + 1));
    if (!text) { balloon.remove(); return; }
    balloon.addEventListener("click", function () {
      if (balloon.classList.contains("popped")) return;
      balloon.classList.add("popped");
      var c = centerOf(balloon);
      confetti(c.x, c.y - 30, 46); hearts(c.x, c.y - 30, 8);
      setTimeout(function () { openNote({ from: balloon, sticker: "balloon", kicker: "Ek dua aapke liye", title: text, action: "Shukriya" }); }, reduce ? 0 : 420);
      // A new one floats up later
      setTimeout(function () { balloon.classList.remove("popped"); }, 9000);
    });
  });

  // Scenes only move while they can be seen
  var scenery = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle("away", !e.isIntersecting); });
  }, { rootMargin: "100px 0px" });
  $$(".scene").forEach(function (el) { scenery.observe(el); });

  // ---------- Five hidden hearts ----------
  feature("#treasure-title", function () {
    var notes = [1, 2, 3, 4, 5].map(function (n) { return words("secret-" + n); }).filter(Boolean);
    if (!notes.length) return;
    // One each in different parts of the page, skipping parts that were switched off
    var favourites = [["#photos", "left:14px;bottom:26px"], ["#moments", "right:16px;bottom:24px"], ["#cake", "left:14px;top:30px"], ["#coupons", "right:18px;bottom:26px"], ["#letter", "left:16px;top:28px"]];
    var spare = [["#wrapped", "left:14px;bottom:8px"], ["#reasons", "right:16px;bottom:26px"], ["#gift", "left:14px;top:30px"], ["#alive", "right:16px;bottom:26px"], ["#openwhen", "left:14px;bottom:24px"], ["#finale", "left:16px;bottom:30px"], [".hero", "left:14px;bottom:26px"]];
    var places = favourites.concat(spare).filter(function (p) { var el = d.querySelector(p[0]); return el && shown(el); }).slice(0, notes.length);
    notes = notes.slice(0, places.length);
    if (!notes.length) return;

    var found = 0, HEART = '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 28C4 20 1 13 1 8.500A7.500 7.500 0 0 1 16 6.500 7.500 7.500 0 0 1 31 8.500C31 13 28 20 16 28Z"/></svg>';
    var chip = element("button", "hunt");
    chip.innerHTML = HEART + "<span></span>";
    d.body.appendChild(chip);
    function count() {
      chip.lastChild.textContent = found + "/" + notes.length;
      chip.setAttribute("aria-label", notes.length + " mein se " + found + " dil mile");
      chip.classList.remove("bump"); void chip.offsetWidth; chip.classList.add("bump");
    }
    count();
    function treasure(from) {
      show(7); rain(120);
      openNote({ from: from, grand: true, sticker: "gift", kicker: "Saare dil mil gaye!", title: words("treasure-title"), text: words("treasure-text"), action: "Shukriya", run: function () { petals(W / 2, H / 2, 40); } });
    }
    chip.addEventListener("click", function () {
      if (found === notes.length) { treasure(chip); return; }
      openNote({ from: chip, kicker: found + " / " + notes.length + " dil mile", title: "Chhupe hue dil", text: "Page ke kono mein chamakte hue chhote dil chhupe hain. Saare mil jaane par ek khazana khulega.", action: "Dhoondna shuru kijiye" });
    });
    places.forEach(function (place, i) {
      var heart = element("button", "secret");
      heart.innerHTML = HEART;
      heart.style.cssText = place[1];
      heart.style.setProperty("--i", i);
      heart.setAttribute("aria-label", "Chhupa hua dil");
      heart.addEventListener("click", function () {
        if (!heart.classList.contains("found")) { heart.classList.add("found"); found++; count(); }
        var c = centerOf(heart), complete = found === notes.length;
        petals(c.x, c.y, 14);
        openNote({
          from: heart, sticker: "heart", kicker: "Secret note " + (i + 1), title: "Aapne dhoondh liya!", text: notes[i],
          action: complete ? "Khazana kholiye" : "Agla dil dhoondiye",
          run: complete ? function () { treasure(heart); } : null,
        });
      });
      d.querySelector(place[0]).appendChild(heart);
    });
    // Tells her about the hearts once she has left the first screen
    var told = false;
    addEventListener("scroll", function () {
      var apology = d.getElementById("sorry");
      if (told || scrollY < innerHeight * 0.8 || (apology && shown(apology) && apology.getBoundingClientRect().bottom > 0)) return;
      told = true;
      chip.classList.add("show");
      whisper("Is page mein " + notes.length + " dil chhupe hain. Chahein toh dhoondiye.");
    }, { passive: true });
  });

  // ---------- The last sky: fireworks wherever she taps ----------
  feature("#finale", function (finale) {
    finale.addEventListener("click", function (e) {
      if (e.target.closest("button")) return;
      firework(e.clientX, e.clientY);
      setTimeout(function () { firework(e.clientX + rnd(-70, 70), e.clientY + rnd(-70, 30)); }, 180);
    });
  });

})();
</script>
<!-- For the editor, which runs no scripts. Last, so slow fonts can't hold back the page -->
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Kalam:wght@400;700&family=Pacifico&family=Quicksand:wght@500;600;700&display=swap"></noscript>
</body>
</html>`;
