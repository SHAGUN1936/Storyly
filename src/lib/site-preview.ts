// Live preview of a page while its details are being edited.
//
// The preview iframe is sandboxed, so the form can't touch its document. Instead a small script is added to
// the preview copy (never to the saved page). It writes text changes in place as they are typed, and reports
// the scroll position so that a rebuild (new photo, new date…) can come back to the same spot.
//
// Messages to the page:   storyly:text { values }
// Messages from the page: storyly:ready, storyly:rebuild, storyly:opened, storyly:scroll { y }
//
// For page authors:
//   data-storyly-rebuild      on a text whose change needs the page's script to run again (a date, a link)
//   window.storylyPreview     set in previews only; { opened: true } means skip the intro screen

export type PreviewState = { y: number; opened: boolean };

const PREVIEW_JS = `
(function () {
  function tell(type, data) { parent.postMessage(Object.assign({ type: "storyly:" + type }, data), "*"); }
  addEventListener("message", function (e) {
    if (e.source !== parent || !e.data || e.data.type !== "storyly:text") return;
    var rebuild = false;
    Object.keys(e.data.values).forEach(function (id) {
      document.querySelectorAll('[data-storyly-slot="' + CSS.escape(id) + '"]').forEach(function (el) {
        if (el.hasAttribute("data-storyly-rebuild")) { rebuild = true; return; }
        el.textContent = "";
        String(e.data.values[id]).split("\\n").forEach(function (line, i) {
          if (i) el.appendChild(document.createElement("br"));
          el.appendChild(document.createTextNode(line));
        });
      });
    });
    if (rebuild) tell("rebuild");
  });
  var waiting = false;
  addEventListener("scroll", function () {
    if (waiting) return;
    waiting = true;
    setTimeout(function () { waiting = false; tell("scroll", { y: scrollY }); }, 150);
  }, { passive: true });
  addEventListener("DOMContentLoaded", function () {
    if (START_Y) requestAnimationFrame(function () { scrollTo({ top: START_Y, behavior: "instant" }); });
    tell("ready");
  });
})();
`;

/** First in <head>, so it is ready before the page's own scripts. */
const addToHead = (html: string, markup: string) =>
  /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (head) => head + markup) : markup + html;

/** The page without a visible scrollbar, as on a phone. It still scrolls. For previews only. */
export const hideScrollbar = (html: string) =>
  addToHead(
    html,
    "<style>html,body{scrollbar-width:none!important}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none!important}</style>",
  );

/** The page with the preview script added, starting where the last preview was. */
export function withLivePreview(html: string, { y, opened }: PreviewState) {
  const startY = Math.max(0, Math.round(Number(y) || 0));
  const script = `<script>window.storylyPreview={opened:${opened === true}};${PREVIEW_JS.replaceAll("START_Y", String(startY))}</script>`;
  return addToHead(hideScrollbar(html), script);
}
