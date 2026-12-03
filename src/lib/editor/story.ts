// How a wish with several pages moves. Chosen in the template editor (Pages panel).
//
//   <body data-storyly-mode="story">                       nothing = only buttons move between pages
//     <div data-storyly-page="cover" data-storyly-seconds="5" data-storyly-transition="fade">…
//
//   scroll   every page one under the other (handled by the site script, see runtime.ts)
//   story    like an Instagram story: bars on top, tap right or left, moves on by itself, hold to pause
//   video    plays by itself with the music after one press; a tap pauses
//   flip     a book: swipe or use the arrows, and the page turns
//   website  a menu with the page names on top
//
// STORY_JS drives every mode but "scroll". It runs after the site script, which shows the pages.

export const MODE_ATTR = "data-storyly-mode";
export const SECONDS_ATTR = "data-storyly-seconds";
export const TRANSITION_ATTR = "data-storyly-transition";
export const DEFAULT_SECONDS = 6;

export const PAGE_MODES = [
  { value: "", label: "Buttons only", hint: "A button takes them to the next page" },
  { value: "scroll", label: "One long scroll", hint: "All pages, one under the other" },
  { value: "story", label: "Story", hint: "Tap left or right, moves on by itself" },
  { value: "video", label: "Video", hint: "Press play once and watch" },
  { value: "flip", label: "Flip book", hint: "Swipe to turn the pages" },
  { value: "website", label: "Website", hint: "A menu with the page names" },
] as const;

export type PageMode = (typeof PAGE_MODES)[number]["value"];

export const PAGE_TRANSITIONS = [
  { value: "", label: "Automatic" },
  { value: "fade", label: "Fade" },
  { value: "slide", label: "Slide in" },
  { value: "zoom", label: "Zoom in" },
  { value: "flip", label: "Page turn" },
  { value: "none", label: "None" },
];

/** True for the modes whose pages move by themselves, so each page has a time. */
export const isTimed = (mode: string) => mode === "story" || mode === "video";

export const STORY_CSS = `
[data-storyly-mode="story"] [data-storyly-page],[data-storyly-mode="video"] [data-storyly-page],[data-storyly-mode="flip"] [data-storyly-page]{min-height:100vh;min-height:100dvh;overflow:hidden}
[data-storyly-mode="story"] [data-storyly-page],[data-storyly-mode="video"] [data-storyly-page],[data-storyly-mode="flip"] [data-storyly-page]{max-width:520px;margin-left:auto;margin-right:auto}
.sl-page-in[data-storyly-transition="fade"]{animation:sl-fade .9s ease both}
.sl-page-in[data-storyly-transition="slide"]{animation:sl-page-slide .6s cubic-bezier(.2,.7,.2,1) both}
.sl-page-in[data-storyly-transition="zoom"]{animation:sl-page-zoom .8s cubic-bezier(.2,.7,.2,1) both}
.sl-page-in[data-storyly-transition="flip"],[data-storyly-mode="flip"] .sl-page-in:not([data-storyly-transition]){animation:sl-turn .75s cubic-bezier(.25,.7,.25,1) both;transform-origin:left center}
.sl-page-in[data-storyly-transition="none"]{animation:none}
[data-storyly-mode="flip"].sl-back .sl-page-in{animation-name:sl-turn-back;transform-origin:right center}
@keyframes sl-page-slide{from{opacity:0;translate:100% 0}}
@keyframes sl-page-zoom{from{opacity:0;scale:.82}}
@keyframes sl-turn{from{transform:perspective(1400px) rotateY(88deg);filter:brightness(.6)}to{transform:perspective(1400px) rotateY(0);filter:none}}
@keyframes sl-turn-back{from{transform:perspective(1400px) rotateY(-88deg);filter:brightness(.6)}to{transform:perspective(1400px) rotateY(0);filter:none}}
[data-storyly-mode="video"] [data-storyly-page]:not([hidden]) img:not([data-storyly-anim]){animation:sl-drift 9s ease-out both}
@keyframes sl-drift{from{scale:1}to{scale:1.08}}
.sl-bars{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));translate:-50% 0;z-index:2147482000;display:flex;gap:4px;width:min(496px,calc(100% - 24px));pointer-events:none;filter:drop-shadow(0 0 2px rgba(0,0,0,.55))}
.sl-bars i{flex:1;height:3px;border-radius:9px;background:rgba(255,255,255,.32);overflow:hidden}
.sl-bars b{display:block;width:0;height:100%;background:#fff}
.sl-pill{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));translate:-50% 0;z-index:2147482000;display:flex;align-items:center;gap:6px;padding:6px;border-radius:99px;background:rgba(9,9,11,.82);color:#fff;font:600 13px system-ui,sans-serif;white-space:nowrap}
.sl-pill button{min-width:40px;height:40px;padding:0 14px;border:0;border-radius:99px;background:rgba(255,255,255,.14);color:#fff;font:inherit;cursor:pointer}
.sl-pill button:disabled{opacity:.35;cursor:default}
.sl-start{position:fixed;inset:0;z-index:2147482500;display:flex;align-items:center;justify-content:center;border:0;background:rgba(9,9,11,.45);cursor:pointer}
.sl-start span{display:flex;align-items:center;gap:10px;padding:18px 30px;border-radius:99px;background:#fff;color:#09090b;font:700 17px system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.35)}
.sl-menu{position:sticky;top:0;z-index:2147482000;display:flex;gap:6px;justify-content:safe center;overflow-x:auto;padding:10px 14px;background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.sl-menu button{flex:none;padding:9px 16px;border:0;border-radius:99px;background:transparent;color:#27272a;font:600 14px system-ui,sans-serif;cursor:pointer}
.sl-menu button[aria-current="page"]{background:#18181b;color:#fff}
[data-storyly-mode="flip"] [data-storyly-page],[data-storyly-mode="video"] [data-storyly-page]{padding-bottom:64px}
@media (prefers-reduced-motion:reduce){.sl-page-in[data-storyly-transition],[data-storyly-mode="flip"] .sl-page-in,[data-storyly-mode="video"] [data-storyly-page] img{animation:none!important}}
`.trim();

export const STORY_JS = `
(function () {
  var body = document.body, mode = body.getAttribute("data-storyly-mode") || "";
  var pages = [].slice.call(document.querySelectorAll("[data-storyly-page]"));
  if (!mode || mode === "scroll" || !pages.length || !window.storylyShow) return;
  var timed = mode === "story" || mode === "video";
  var busy = "a,button,input,textarea,select,label,summary,video,iframe,form,[data-storyly-action],[data-storyly-music],[data-storyly-burst],[data-storyly-popup],[data-storyly-anim-on='click'],.sl-menu,.sl-pill";
  var at = 0, spent = 0, playing = mode === "story", held = false, ended = false, last = 0;
  var bars = [], menu = [], count, back, next, toggle;
  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    if (tag === "button") el.type = "button";
    return el;
  }
  function shown() {
    for (var i = 0; i < pages.length; i++) if (!pages[i].hidden) return i;
    return 0;
  }
  function go(i) {
    if (i < 0 || i >= pages.length) return;
    body.classList.toggle("sl-back", i < at);
    window.storylyShow(pages[i].getAttribute("data-storyly-page"));
  }
  function step(by) {
    if (by > 0 && at === pages.length - 1) return;
    go(at + by);
  }
  function seconds() { return Math.max(1, parseFloat(pages[at].getAttribute("data-storyly-seconds")) || 6); }
  function draw() {
    bars.forEach(function (bar, i) { bar.style.width = (i < at ? 100 : i > at ? 0 : Math.min(100, spent / seconds() * 100)) + "%"; });
    menu.forEach(function (b, i) { if (i === at) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (count) count.textContent = (at + 1) + " / " + pages.length;
    if (back) back.disabled = at === 0;
    if (next) next.disabled = at === pages.length - 1;
    if (toggle) toggle.textContent = ended ? "Replay" : playing ? "Pause" : "Play";
  }
  function changed() { at = shown(); spent = 0; ended = false; draw(); }
  document.addEventListener("storyly:page", changed);

  if (timed) {
    var row = make("div", "sl-bars");
    pages.forEach(function () { var i = make("i"), b = make("b"); i.appendChild(b); row.appendChild(i); bars.push(b); });
    body.appendChild(row);
  }
  if (mode === "flip" || mode === "video") {
    var pill = make("div", "sl-pill");
    if (mode === "flip") {
      back = make("button", "", "\\u2039"); next = make("button", "", "\\u203a"); count = make("span");
      back.setAttribute("aria-label", "Previous page"); next.setAttribute("aria-label", "Next page");
      back.onclick = function () { step(-1); };
      next.onclick = function () { step(1); };
      pill.append(back, count, next);
    } else {
      toggle = make("button", "", "Play");
      toggle.onclick = function () { press(); };
      pill.appendChild(toggle);
    }
    body.appendChild(pill);
  }
  if (mode === "website" && pages.length > 1) {
    var nav = make("nav", "sl-menu");
    pages.forEach(function (p, i) {
      var b = make("button", "", p.getAttribute("data-storyly-name") || "Page " + (i + 1));
      b.onclick = function () { go(i); };
      menu.push(b);
      nav.appendChild(b);
    });
    body.insertBefore(nav, body.firstChild);
  }
  function music(on) {
    var button = document.querySelector("[data-storyly-music]");
    if (!button || !button.getAttribute("data-storyly-music")) return;
    if (button.classList.contains("sl-playing") !== on) button.click();
  }
  /** Play, pause or watch again. */
  function press() {
    if (ended) { playing = true; go(0); changed(); }
    else playing = !playing;
    if (mode === "video") music(playing);
    draw();
  }
  if (mode === "video") {
    var start = make("button", "sl-start");
    start.appendChild(make("span", "", "\\u25b6  Play"));
    start.onclick = function (e) { e.stopPropagation(); start.remove(); playing = true; spent = 0; music(true); draw(); };
    body.appendChild(start);
  }

  var downAt = 0, downX = 0, downY = 0, swiped = false;
  document.addEventListener("pointerdown", function (e) { downAt = Date.now(); downX = e.clientX; downY = e.clientY; swiped = false; held = mode === "story" && !e.target.closest(busy); });
  document.addEventListener("pointercancel", function () { held = false; });
  document.addEventListener("pointerup", function (e) {
    held = false;
    var dx = e.clientX - downX;
    if (mode === "flip" && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - downY)) { swiped = true; step(dx < 0 ? 1 : -1); }
  });
  // A finger sliding sideways must turn the page, not select or scroll it
  if (mode === "flip") body.style.touchAction = "pan-y";
  document.addEventListener("click", function (e) {
    if (swiped || !timed || e.target.closest(busy) || document.querySelector("[data-storyly-popup].sl-open")) return;
    // A long press only paused it
    if (mode === "story" && Date.now() - downAt > 350) return;
    if (mode === "video") { press(); return; }
    if (ended) { go(0); changed(); return; }
    step(e.clientX < window.innerWidth * 0.32 ? -1 : 1);
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("input,textarea,select")) return;
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === " " && timed && !(e.target.closest && e.target.closest("button,a,summary"))) { e.preventDefault(); press(); }
  });

  function tick(now) {
    var passed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (playing && !held && !ended && !document.hidden && !document.querySelector("[data-storyly-popup].sl-open")) {
      spent += passed;
      if (spent >= seconds()) {
        if (at < pages.length - 1) step(1);
        else { ended = true; playing = false; spent = seconds(); if (mode === "story") playing = true; }
      }
      draw();
    }
    requestAnimationFrame(tick);
  }
  changed();
  if (timed) requestAnimationFrame(function (now) { last = now; requestAnimationFrame(tick); });
})();
`.trim();
