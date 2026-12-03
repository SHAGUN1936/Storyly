// What the editor adds to a saved page so its features work without the editor:
// hidden layers, entrance animations, Google fonts and the countdown script.
// Everything is tagged with a data-storyly-* attribute so it is added only once.

import { pauseScript } from "./dom";
import { MODE_ATTR, STORY_CSS, STORY_JS } from "./story";

export const ANIMATIONS = [
  { id: "fade", label: "Fade in" },
  { id: "slide-up", label: "Slide up" },
  { id: "slide-down", label: "Slide down" },
  { id: "slide-left", label: "Slide from right" },
  { id: "slide-right", label: "Slide from left" },
  { id: "zoom-in", label: "Zoom in" },
  { id: "zoom-out", label: "Zoom out" },
  { id: "blur", label: "Blur in" },
  { id: "pop", label: "Pop" },
  { id: "bounce", label: "Bounce in" },
  { id: "drop", label: "Drop in" },
  { id: "flip-up", label: "Flip up" },
  { id: "flip-side", label: "Flip from the side" },
  { id: "rotate-in", label: "Spin in" },
  { id: "unfold", label: "Unfold" },
  { id: "wipe", label: "Wipe across" },
  { id: "iris", label: "Open from the middle" },
  { id: "shake", label: "Shake" },
  { id: "tada", label: "Tada" },
  { id: "float", label: "Float (loop)", loop: true },
  { id: "pulse", label: "Pulse (loop)", loop: true },
  { id: "heartbeat", label: "Heartbeat (loop)", loop: true },
  { id: "sway", label: "Sway (loop)", loop: true },
  { id: "spin", label: "Spin (loop)", loop: true },
  { id: "glow", label: "Glow (loop)", loop: true },
] as const;

export const isLoop = (id: string) => ANIMATIONS.some((a) => a.id === id && "loop" in a);

export const EASINGS = [
  { value: "", label: "Smooth" },
  { value: "linear", label: "Steady" },
  { value: "ease-in", label: "Starts slow" },
  { value: "cubic-bezier(.16,1,.3,1)", label: "Quick, then gentle" },
  { value: "cubic-bezier(.34,1.56,.64,1)", label: "Springy" },
  { value: "cubic-bezier(.68,-.6,.32,1.6)", label: "Elastic" },
];

/** Text that arrives piece by piece (data-storyly-text). */
export const TEXT_EFFECTS = [
  { value: "", label: "None" },
  { value: "words", label: "Word by word" },
  { value: "letters", label: "Letter by letter" },
  { value: "type", label: "Typewriter" },
];

/** What an element does while the mouse is over it (data-storyly-hover). */
export const HOVER_EFFECTS = [
  { value: "", label: "None" },
  { value: "lift", label: "Lift" },
  { value: "grow", label: "Grow" },
  { value: "tilt", label: "Tilt" },
  { value: "glow", label: "Glow" },
  { value: "bright", label: "Brighten" },
  { value: "colour", label: "Grey to colour" },
];

/** What bursts out of an element when it is clicked (data-storyly-burst). */
export const BURSTS = [
  { value: "", label: "None" },
  { value: "confetti", label: "Confetti" },
  { value: "hearts", label: "Hearts" },
  { value: "stars", label: "Stars" },
  { value: "petals", label: "Petals" },
  { value: "fireworks", label: "Fireworks" },
];

/** How a popup arrives (data-storyly-popup-style). */
export const POPUP_STYLES = [
  { value: "", label: "Pop" },
  { value: "sheet", label: "Slide up from below" },
  { value: "side", label: "Slide in from the side" },
  { value: "unfold", label: "Unfold like paper" },
  { value: "zoom", label: "Zoom out" },
];

const RUNTIME_CSS = `
[data-storyly-hidden]{display:none!important}
[data-storyly-anim]{animation-duration:var(--sl-dur,.8s);animation-delay:var(--sl-delay,0s);animation-fill-mode:both;animation-timing-function:var(--sl-ease,cubic-bezier(.2,.7,.2,1));animation-iteration-count:var(--sl-repeat,1)}
@keyframes sl-fade{from{opacity:0}}
@keyframes sl-slide-up{from{opacity:0;translate:0 40px}}
@keyframes sl-slide-down{from{opacity:0;translate:0 -40px}}
@keyframes sl-slide-left{from{opacity:0;translate:40px 0}}
@keyframes sl-slide-right{from{opacity:0;translate:-40px 0}}
@keyframes sl-zoom-in{from{opacity:0;scale:.85}}
@keyframes sl-zoom-out{from{opacity:0;scale:1.15}}
@keyframes sl-blur{from{opacity:0;filter:blur(12px)}}
@keyframes sl-pop{0%{opacity:0;scale:.6}70%{opacity:1;scale:1.05}100%{scale:1}}
@keyframes sl-bounce{0%{opacity:0;scale:.3}50%{opacity:1;scale:1.12}70%{scale:.94}85%{scale:1.03}100%{scale:1}}
@keyframes sl-drop{0%{opacity:0;translate:0 -160px}60%{opacity:1;translate:0 14px}80%{translate:0 -6px}}
@keyframes sl-flip-up{from{opacity:0;transform:perspective(900px) rotateX(-90deg)}}
@keyframes sl-flip-side{from{opacity:0;transform:perspective(900px) rotateY(90deg)}}
@keyframes sl-rotate-in{from{opacity:0;rotate:-200deg;scale:.4}}
@keyframes sl-unfold{from{opacity:0;transform:scaleY(0)}}
@keyframes sl-wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@keyframes sl-iris{from{clip-path:circle(0 at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}}
@keyframes sl-shake{20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}
@keyframes sl-tada{10%,20%{transform:scale(.9) rotate(-4deg)}30%,50%,70%{transform:scale(1.1) rotate(4deg)}40%,60%{transform:scale(1.1) rotate(-4deg)}}
@keyframes sl-heartbeat{0%,50%,100%{transform:none}14%,38%{transform:scale(1.14)}26%{transform:none}}
@keyframes sl-sway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
@keyframes sl-spin{to{transform:rotate(1turn)}}
@keyframes sl-glow{to{filter:drop-shadow(0 0 16px currentColor) brightness(1.15)}}
@keyframes sl-float{to{translate:0 -10px}}
@keyframes sl-pulse{to{scale:1.05}}
${ANIMATIONS.map(({ id }) => `[data-storyly-anim="${id}"]{animation-name:sl-${id}}`).join("\n")}
[data-storyly-anim="float"],[data-storyly-anim="pulse"]{animation-iteration-count:infinite;animation-direction:alternate;animation-timing-function:ease-in-out;animation-fill-mode:none}
${ANIMATIONS.filter((a) => "loop" in a && !["float", "pulse"].includes(a.id))
  .map((a) => `[data-storyly-anim="${a.id}"]`)
  .join(",")}{animation-iteration-count:infinite;animation-fill-mode:none;animation-duration:var(--sl-dur,1.6s)}
[data-storyly-anim="sway"],[data-storyly-anim="glow"]{animation-direction:alternate;animation-timing-function:ease-in-out}
[data-storyly-anim="spin"]{animation-timing-function:linear}
[data-storyly-anim="unfold"]{transform-origin:top}
[data-storyly-anim-on="hover"]:not(:hover),[data-storyly-anim-on="click"]:not(.sl-run){animation-name:none!important}
[data-storyly-hover]{transition:transform .35s cubic-bezier(.2,.8,.2,1),filter .35s,box-shadow .35s}
[data-storyly-hover="lift"]:hover{transform:translateY(-8px);box-shadow:0 22px 44px rgba(0,0,0,.28)}
[data-storyly-hover="grow"]:hover{transform:scale(1.06)}
[data-storyly-hover="tilt"]:hover{transform:perspective(900px) rotateX(7deg) rotateY(-9deg)}
[data-storyly-hover="glow"]:hover{filter:drop-shadow(0 0 18px currentColor)}
[data-storyly-hover="bright"]:hover{filter:brightness(1.18) saturate(1.1)}
[data-storyly-hover="colour"]{filter:grayscale(1)}
[data-storyly-hover="colour"]:hover{filter:none}
.sl-word{display:inline-block;white-space:pre}
.sl-piece{display:inline-block;opacity:0}
.sl-go .sl-piece{opacity:1;animation:sl-slide-up var(--sl-dur,.8s) cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--sl-delay,0s) + var(--sl-n)*55ms)}
.sl-go.sl-type .sl-piece{animation:sl-fade .01s both;animation-delay:calc(var(--sl-delay,0s) + var(--sl-n)*45ms)}
@supports (animation-timeline:view()){[data-storyly-anim-on="scroll"]${ANIMATIONS.filter((a) => "loop" in a)
  .map((a) => `:not([data-storyly-anim="${a.id}"])`)
  .join("")}{animation-timeline:view();animation-range:entry 0% cover 30%;animation-duration:auto;animation-delay:0s}}
@media (prefers-reduced-motion:reduce){[data-storyly-anim],.sl-piece{animation:none!important}.sl-piece{opacity:1}[data-storyly-hover]{transition:none;transform:none!important}}
[data-storyly-page][hidden]{display:none!important}
.sl-page-in{animation:sl-page .55s cubic-bezier(.2,.7,.2,1) both}
@keyframes sl-page{from{opacity:0;translate:0 24px}}
[data-storyly-action],[data-storyly-music]{cursor:pointer}
[data-storyly-music] .sl-on{display:none}
[data-storyly-music].sl-playing .sl-on{display:inline}
[data-storyly-music].sl-playing .sl-off{display:none}
[data-storyly-music].sl-playing{animation:sl-pulse 1.2s ease-in-out infinite alternate}
[data-storyly-popup]{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(9,9,11,.6);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);overflow:auto}
[data-storyly-popup].sl-open{display:flex;animation:sl-fade .3s ease both}
[data-storyly-popup].sl-open>[data-storyly-popup-box]{animation:sl-pop .45s cubic-bezier(.2,.7,.2,1) both}
@keyframes sl-sheet{from{translate:0 100vh}}
@keyframes sl-side{from{translate:100vw 0}}
@keyframes sl-zoom-far{from{opacity:0;scale:1.6}}
[data-storyly-popup-style="sheet"]{align-items:flex-end!important;padding-bottom:0!important}
[data-storyly-popup-style="sheet"].sl-open>[data-storyly-popup-box]{animation-name:sl-sheet;animation-duration:.55s}
[data-storyly-popup-style="side"].sl-open>[data-storyly-popup-box]{animation-name:sl-side;animation-duration:.55s}
[data-storyly-popup-style="unfold"].sl-open>[data-storyly-popup-box]{animation-name:sl-flip-up;animation-duration:.7s;transform-origin:top}
[data-storyly-popup-style="zoom"].sl-open>[data-storyly-popup-box]{animation-name:sl-zoom-far}
[data-storyly-popup-box]{position:relative;max-height:calc(100vh - 48px);overflow:auto}
@media (prefers-reduced-motion:reduce){.sl-page-in,[data-storyly-popup].sl-open,[data-storyly-popup].sl-open>[data-storyly-popup-box]{animation:none!important}}
${STORY_CSS}
`.trim();

/**
 * Pages, popups and click actions on a saved page:
 *   [data-storyly-page="id"]           one page; only one is shown at a time (the first on open)
 *   [data-storyly-popup="id"]          a popup, opened by an action or automatically
 *                                      (data-storyly-popup-auto="<seconds>")
 *   [data-storyly-action][data-storyly-target]   on click: page | popup | close | scroll | link | call | email
 *                                                | whatsapp ("number|message")
 *                                                | toggle | animate (target: a data-storyly-key)
 *                                                | music | copy (target: the text)
 *   [data-storyly-burst]           on click: confetti, hearts… (with or without an action)
 *   [data-storyly-popup-scroll]    opens a popup once, when that much (%) of the page has been seen
 *   [data-storyly-anim-on="click"] plays its animation when clicked
 *   [data-storyly-text]            text that arrives piece by piece when it comes into view
 */
const SITE_JS = `
(function () {
  var pages = [].slice.call(document.querySelectorAll("[data-storyly-page]"));
  var opened = false;
  function showPage(id) {
    if (!pages.length) return;
    var next = pages.filter(function (p) { return p.getAttribute("data-storyly-page") === id; })[0] || pages[0];
    // One long scroll: every page stays, and "go to page" scrolls to it
    if (document.body.getAttribute("data-storyly-mode") === "scroll") {
      pages.forEach(function (p) { p.hidden = false; });
      closePopups();
      if (opened) next.scrollIntoView({ behavior: "smooth", block: "start" });
      opened = true;
      return;
    }
    pages.forEach(function (p) { p.hidden = p !== next; });
    next.classList.remove("sl-page-in");
    void next.offsetWidth;
    next.classList.add("sl-page-in");
    closePopups();
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent("storyly:page"));
  }
  // The story script (see story.ts) turns pages through this
  window.storylyShow = showPage;
  function linkFor(action, target) {
    if (!target) return "";
    if (action === "link") return target;
    if (action === "call") return "tel:" + target.replace(/[^+\\d]/g, "");
    if (action === "email") return "mailto:" + target;
    if (action === "whatsapp") {
      var parts = target.split("|");
      return "https://wa.me/" + parts[0].replace(/\\D/g, "") + (parts[1] ? "?text=" + encodeURIComponent(parts[1]) : "");
    }
    return "";
  }
  function popup(id) { return document.querySelector('[data-storyly-popup="' + id + '"]'); }
  function openPopup(id) { var p = popup(id); if (p) { closePopups(); p.classList.add("sl-open"); } }
  function closePopups() { [].forEach.call(document.querySelectorAll("[data-storyly-popup].sl-open"), function (p) { p.classList.remove("sl-open"); }); }
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Saved pages are shown in a frame that may not use navigator.clipboard
  function copyText(text) {
    var box = document.createElement("textarea"), note = document.createElement("div"), before = document.activeElement;
    box.value = text;
    box.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.appendChild(box);
    box.focus({ preventScroll: true });
    box.select();
    var done = false;
    try { done = document.execCommand("copy"); } catch (err) {}
    box.remove();
    if (before && before.focus) before.focus({ preventScroll: true });
    note.setAttribute("role", "status");
    note.textContent = done ? "Copied" : text;
    note.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483600;padding:10px 18px;border-radius:99px;background:#09090b;color:#fff;font:500 14px system-ui,sans-serif";
    document.body.appendChild(note);
    setTimeout(function () { note.remove(); }, done ? 1600 : 6000);
  }
  var one = function (key) { return key ? document.querySelector('[data-storyly-key="' + CSS.escape(key) + '"]') : null; };
  function replay(el) {
    el.classList.remove("sl-run");
    var name = el.getAttribute("data-storyly-anim");
    el.removeAttribute("data-storyly-anim");
    void el.offsetWidth;
    if (name) el.setAttribute("data-storyly-anim", name);
    el.classList.add("sl-run");
  }
  // Bursts are drawn on one canvas, which is there only while something is moving
  var sky = null, bits = [];
  function burst(kind, x, y) {
    if (calm) return;
    if (!sky) {
      sky = document.createElement("canvas");
      sky.setAttribute("aria-hidden", "true");
      sky.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:2147483600;pointer-events:none";
      sky.width = innerWidth; sky.height = innerHeight;
      document.body.appendChild(sky);
      requestAnimationFrame(paint);
    }
    var looks = {
      confetti: ["#f43f5e", "#f59e0b", "#10b981", "#3b82f6", "#a855f7"], hearts: ["#f43f5e", "#fb7185", "#e11d48"],
      stars: ["#fde047", "#fbbf24", "#ffffff"], petals: ["#be123c", "#e11d48", "#fb7185"], fireworks: ["#fde047", "#f472b6", "#60a5fa", "#ffffff"]
    };
    var colours = looks[kind] || looks.confetti, round = kind === "fireworks";
    for (var i = 0; i < 70 && bits.length < 500; i++) {
      var angle = round ? i / 70 * 6.283 : -Math.PI * Math.random(), speed = round ? 2 + Math.random() * 5 : 4 + Math.random() * 9;
      bits.push({ kind: kind, x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, turn: Math.random() * 6, spin: Math.random() * 0.3 - 0.15,
        size: 7 + Math.random() * 11, colour: colours[i % colours.length], life: 80 + Math.random() * 50, pull: round ? 0.05 : kind === "petals" ? 0.1 : 0.24 });
    }
  }
  function paint() {
    var c = sky.getContext("2d");
    c.clearRect(0, 0, sky.width, sky.height);
    bits = bits.filter(function (b) {
      b.vx *= 0.975; b.vy = b.vy * 0.975 + b.pull; b.x += b.vx; b.y += b.vy; b.turn += b.spin;
      c.save();
      c.globalAlpha = Math.min(1, b.life / 35);
      c.fillStyle = b.colour;
      c.translate(b.x, b.y); c.rotate(b.turn);
      c.beginPath();
      if (b.kind === "hearts") {
        var s = b.size / 2;
        c.moveTo(0, s); c.bezierCurveTo(-s * 2, -s * 0.4, -s, -s * 1.6, 0, -s * 0.5); c.bezierCurveTo(s, -s * 1.6, s * 2, -s * 0.4, 0, s);
      } else if (b.kind === "stars") {
        for (var i = 0; i < 10; i++) { var r = i % 2 ? b.size * 0.25 : b.size * 0.6, a = i * 0.6283; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      } else if (b.kind === "petals") c.ellipse(0, 0, b.size * 0.6, b.size * 0.3, 0, 0, 6.283);
      else if (b.kind === "fireworks") c.arc(0, 0, b.size * 0.16, 0, 6.283);
      else c.rect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      c.fill();
      c.restore();
      return --b.life > 0 && b.y < sky.height + 40;
    });
    if (bits.length) { requestAnimationFrame(paint); return; }
    sky.remove();
    sky = null;
  }
  document.addEventListener("click", function (e) {
    var from = e.target.closest && e.target.closest("[data-storyly-burst]");
    if (from) {
      // A keyboard press has no position
      var box = from.getBoundingClientRect();
      burst(from.getAttribute("data-storyly-burst"), e.clientX || box.left + box.width / 2, e.clientY || box.top + box.height / 2);
    }
    var moving = e.target.closest && e.target.closest('[data-storyly-anim-on="click"]');
    if (moving) replay(moving);
    var open = e.target.closest && e.target.closest("[data-storyly-popup].sl-open");
    if (open && e.target === open) { closePopups(); return; }
    var el = e.target.closest && e.target.closest("[data-storyly-action]");
    if (!el) return;
    var action = el.getAttribute("data-storyly-action"), target = el.getAttribute("data-storyly-target") || "";
    if (action === "page") { e.preventDefault(); showPage(target); }
    else if (action === "popup") { e.preventDefault(); openPopup(target); }
    else if (action === "close") { e.preventDefault(); closePopups(); }
    else if (action === "toggle") {
      e.preventDefault();
      var part = one(target);
      if (part) part.toggleAttribute("data-storyly-hidden");
    }
    else if (action === "animate") { e.preventDefault(); var mover = one(target); if (mover) replay(mover); }
    else if (action === "music") { e.preventDefault(); var player = document.querySelector("[data-storyly-music]"); if (player && player !== el) player.click(); }
    else if (action === "copy") { e.preventDefault(); copyText(target); }
    else if (action === "scroll") { e.preventDefault(); var to = document.getElementById(target); if (to) to.scrollIntoView({ behavior: "smooth", block: "start" }); }
    else {
      var url = linkFor(action, target);
      if (url) { e.preventDefault(); window.open(url, "_blank", "noopener"); }
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePopups(); });
  [].forEach.call(document.querySelectorAll("[data-storyly-popup-auto]"), function (p) {
    var wait = parseFloat(p.getAttribute("data-storyly-popup-auto")) || 0;
    setTimeout(function () { openPopup(p.getAttribute("data-storyly-popup")); }, wait * 1000);
  });
  [].forEach.call(document.querySelectorAll("[data-storyly-popup-scroll]"), function (p) {
    var at = parseFloat(p.getAttribute("data-storyly-popup-scroll")) || 50;
    function check() {
      var room = document.documentElement.scrollHeight - innerHeight;
      if (room < 1 || scrollY / room * 100 < at) return;
      removeEventListener("scroll", check);
      openPopup(p.getAttribute("data-storyly-popup"));
    }
    addEventListener("scroll", check, { passive: true });
  });
  // Text effects. Hindi and other joined scripts move word by word, so their letters never come apart
  if (!calm && "IntersectionObserver" in window) {
    var arriving = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("sl-go");
        arriving.unobserve(entry.target);
      });
    }, { threshold: 0.2 });
    [].forEach.call(document.querySelectorAll("[data-storyly-text]"), function (el) {
      var how = el.getAttribute("data-storyly-text"), n = 0, joined = /[^\\u0000-\\u024f\\u2000-\\u206f]/.test(el.textContent);
      function piece(text) { var s = document.createElement("span"); s.className = "sl-piece"; s.textContent = text; s.style.setProperty("--sl-n", n++); return s; }
      var label = el.textContent.trim();
      [].slice.call(el.childNodes).forEach(function (node) {
        if (node.nodeType !== 3) return;
        var out = document.createDocumentFragment();
        node.textContent.split(/(\\s+)/).forEach(function (word) {
          if (!word.trim()) { out.appendChild(document.createTextNode(word)); return; }
          if (how === "words" || joined) { out.appendChild(piece(word)); return; }
          var box = document.createElement("span");
          box.className = "sl-word";
          word.split("").forEach(function (letter) { box.appendChild(piece(letter)); });
          out.appendChild(box);
        });
        node.replaceWith(out);
      });
      if (!n) return;
      if (how !== "words" && /^H[1-6]$/.test(el.tagName)) el.setAttribute("aria-label", label);
      if (how === "type") el.classList.add("sl-type");
      arriving.observe(el);
    });
  }
  // RSVP / contact forms: the answers go out as a WhatsApp message or an email draft
  [].forEach.call(document.querySelectorAll("form[data-storyly-form]"), function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var lines = [];
      [].forEach.call(form.elements, function (field) {
        if (field.name && field.value) lines.push(field.name + ": " + field.value);
      });
      var to = form.getAttribute("data-storyly-target") || "";
      var text = (form.getAttribute("data-storyly-intro") || "") + "\\n" + lines.join("\\n");
      var url = form.getAttribute("data-storyly-form") === "email"
        ? "mailto:" + to + "?subject=" + encodeURIComponent(form.getAttribute("data-storyly-intro") || "RSVP") + "&body=" + encodeURIComponent(text)
        : "https://wa.me/" + to.replace(/\\D/g, "") + "?text=" + encodeURIComponent(text);
      window.open(url, "_blank", "noopener");
      var done = form.querySelector("[data-storyly-done]");
      if (done) done.hidden = false;
    });
  });
  // Music: a play / pause button. The link can say which part to loop and how loud (see lib/song)
  [].forEach.call(document.querySelectorAll("[data-storyly-music]"), function (button) {
    var link = (button.getAttribute("data-storyly-music") || "").split("#");
    // A button without a song would do nothing
    if (!link[0]) { button.style.display = "none"; return; }
    var info = new URLSearchParams(link[1] || ""), part = (info.get("t") || "").split(",");
    var start = +part[0] || 0, end = +part[1] || 0, audio = new Audio(link[0]);
    audio.volume = Math.min(1, Math.max(0, (+info.get("v") || 100) / 100));
    audio.addEventListener("loadedmetadata", function () { if (start) audio.currentTime = start; });
    audio.addEventListener("timeupdate", function () { if (end > start && audio.currentTime >= end) audio.currentTime = start; });
    audio.addEventListener("ended", function () { audio.currentTime = start; audio.play(); });
    button.addEventListener("click", function () {
      if (audio.paused) { audio.play(); button.classList.add("sl-playing"); }
      else { audio.pause(); button.classList.remove("sl-playing"); }
    });
  });
  showPage(pages.length ? pages[0].getAttribute("data-storyly-page") : "");
})();
`.trim();

const COUNTDOWN_JS = `
document.querySelectorAll("[data-storyly-countdown]").forEach(function (el) {
  function tick() {
    var left = new Date(el.getAttribute("data-storyly-countdown")) - new Date();
    if (isNaN(left)) return;
    left = Math.max(0, left);
    var v = [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1e3) % 60];
    el.querySelectorAll("[data-unit]").forEach(function (n, i) { n.textContent = String(v[i]).padStart(2, "0"); });
  }
  tick();
  setInterval(tick, 1000);
});
`.trim();

/** Fonts offered in the editor. Google fonts are linked into the page when first used. */
export const FONTS = [
  { label: "Page default", value: "" },
  { label: "Inter", value: "Inter", google: true },
  { label: "Poppins", value: "Poppins", google: true },
  { label: "Montserrat", value: "Montserrat", google: true },
  { label: "DM Sans", value: "DM Sans", google: true },
  { label: "Space Grotesk", value: "Space Grotesk", google: true },
  { label: "Playfair Display", value: "Playfair Display", google: true },
  { label: "Cormorant Garamond", value: "Cormorant Garamond", google: true },
  { label: "Lora", value: "Lora", google: true },
  { label: "DM Serif Display", value: "DM Serif Display", google: true },
  { label: "Dancing Script", value: "Dancing Script", google: true },
  { label: "Great Vibes", value: "Great Vibes", google: true },
  { label: "Pacifico", value: "Pacifico", google: true },
  { label: "Georgia", value: "Georgia" },
  { label: "Arial", value: "Arial" },
  { label: "Courier New", value: "Courier New" },
];

function ensureHeadChild(doc: Document, selector: string, create: () => Element) {
  const found = doc.head.querySelector(selector);
  if (found) return found;
  const el = create();
  doc.head.appendChild(el);
  return el;
}

/** Adds the hidden-layer and animation styles to the page (once). */
export function ensureRuntimeStyle(doc: Document) {
  const style = ensureHeadChild(doc, "style[data-storyly-runtime]", () => {
    const el = doc.createElement("style");
    el.setAttribute("data-storyly-runtime", "");
    return el;
  });
  if (style.textContent !== RUNTIME_CSS) style.textContent = RUNTIME_CSS;
}

/** Links a Google font into the page (once). */
export function ensureFont(doc: Document, family: string) {
  const font = FONTS.find((f) => f.value === family);
  if (!font?.google) return;
  ensureHeadChild(doc, `link[data-storyly-font="${family}"]`, () => {
    const link = doc.createElement("link");
    link.rel = "stylesheet";
    link.setAttribute("data-storyly-font", family);
    link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@400;500;600;700&display=swap`;
    return link;
  });
}

/** The runtime of a page written outside the editor (see new-story.ts): the same style and scripts. */
export function runtimeMarkup({ story, countdown }: { story: boolean; countdown: boolean }) {
  const script = (name: string, code: string) => `<script data-storyly-runtime="${name}">${code}</script>`;
  return {
    style: `<style data-storyly-runtime="">${RUNTIME_CSS}</style>`,
    scripts: [
      countdown && script("countdown", COUNTDOWN_JS),
      script("site", SITE_JS),
      story && script("story", STORY_JS),
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

/** Adds (or updates) one of the page's own scripts. The editor itself never runs them. */
function ensureScript(doc: Document, name: string, code: string) {
  let script = doc.querySelector(`script[data-storyly-runtime="${name}"]`);
  if (!script) {
    script = doc.createElement("script");
    script.setAttribute("data-storyly-runtime", name);
    pauseScript(script);
  }
  if (script.textContent !== code) script.textContent = code;
  // Always last in <body>, so everything it looks for already exists when it runs
  if (doc.body.lastElementChild !== script) doc.body.appendChild(script);
}

/** The script that makes countdown blocks tick. */
export function ensureCountdownScript(doc: Document) {
  ensureScript(doc, "countdown", COUNTDOWN_JS);
}

/** The scripts behind pages, popups, click actions and story modes. Added when the page uses any of them. */
export function ensureSiteScript(doc: Document) {
  const used = doc.querySelector(
    "[data-storyly-page], [data-storyly-popup], [data-storyly-action], [data-storyly-form], [data-storyly-music], [data-storyly-burst], [data-storyly-text], [data-storyly-anim-on='click']",
  );
  const mode = doc.body.getAttribute(MODE_ATTR);
  const driven = !!mode && mode !== "scroll";
  if (!driven) doc.querySelector('script[data-storyly-runtime="story"]')?.remove();
  if (used) ensureScript(doc, "site", SITE_JS);
  else doc.querySelector('script[data-storyly-runtime="site"]')?.remove();
  // After the site script, which it works with
  if (used && driven) ensureScript(doc, "story", STORY_JS);
}
