// Every shared page shows a small "made on Storyly" mark at the very end, so anyone who sees it knows where it was
// made and can make their own. It is added when a page is shown (see SiteFrame), not saved into the template, so it is
// on every template — now and later — and can't be edited away. It is a floating "signature" chip with its own glass
// background and a gold edge, so it reads well on any template's colours, whatever fonts or background that template uses.

import { siteConfig, siteUrl } from "@/config/site";

const MARK = "data-storyly-brand";

/** The brand's bookmark, the same shape as the logo (src/components/brand/logo.tsx), on its own tile. */
const LOGO =
  '<svg viewBox="0 0 32 32" width="13" height="13" aria-hidden="true" style="display:block"><path d="M11 7h10v19l-5-4-5 4Z" fill="#171008"></path></svg>';

/** A page, with the Storyly signature added once at the very end. */
export function withBranding(html: string): string {
  if (html.includes(MARK)) return html;
  const href = siteUrl().replace(/["\\]/g, encodeURIComponent);
  const name = siteConfig.name;
  const A = `a[${MARK}]`;
  const W = `[${MARK}-wrap]`;
  const css = [
    `${W}{box-sizing:border-box;width:100%;margin:0;padding:22px 16px calc(24px + env(safe-area-inset-bottom));display:flex;justify-content:center;pointer-events:none}`,
    `${A}{pointer-events:auto;position:relative;z-index:1;display:inline-flex;align-items:center;gap:10px;max-width:calc(100% - 8px);padding:8px 17px 8px 9px;border-radius:999px;text-decoration:none;white-space:nowrap;font:500 12.5px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;letter-spacing:.015em;color:#efe6d6;background:linear-gradient(145deg,rgba(40,28,17,.93),rgba(20,13,8,.95));box-shadow:0 1px 0 rgba(255,240,210,.09) inset,0 0 0 1px rgba(214,180,110,.42),0 12px 28px -12px rgba(0,0,0,.72);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);transition:transform .25s ease,box-shadow .25s ease}`,
    `${A}:hover{transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,240,210,.14) inset,0 0 0 1px rgba(230,198,134,.7),0 16px 32px -12px rgba(0,0,0,.78)}`,
    `${A} .sl-k{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:#fff;box-shadow:0 0 0 1px rgba(214,180,110,.55),0 1px 2px rgba(0,0,0,.45)}`,
    `${A} i{font-style:normal;opacity:.66}`,
    `${A} b{font-weight:700;letter-spacing:.03em;background:linear-gradient(104deg,#caa258 0%,#f7e7bb 28%,#e4c074 46%,#fff4d2 58%,#d8b063 74%,#f0d79c 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;animation:sl-sheen 6s ease-in-out infinite}`,
    `@keyframes sl-sheen{0%,18%{background-position:100% 0}64%,100%{background-position:0 0}}`,
    `@media (prefers-reduced-motion:reduce){${A} b{animation:none}${A}{transition:none}}`,
    `@media print{${A}{background:none;color:#555;box-shadow:0 0 0 1px #ccc}${A} .sl-k{box-shadow:0 0 0 1px #bbb}${A} b{-webkit-text-fill-color:#111;color:#111}}`,
  ].join("");
  const badge =
    `<style>${css}</style>` +
    `<div ${MARK}-wrap>` +
    `<a ${MARK} href="${href}" target="_blank" rel="noopener noreferrer" aria-label="Made with ${name}">` +
    `<span class="sl-k">${LOGO}</span><span><i>Made with</i> <b>${name}</b></span></a></div>`;
  const at = html.toLowerCase().lastIndexOf("</body>");
  return at === -1 ? html + badge : html.slice(0, at) + badge + html.slice(at);
}
