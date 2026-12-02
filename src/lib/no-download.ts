// Makes the personal photos and videos harder to save. This is privacy by friction, not DRM: it stops the easy
// ways (right-click / long-press "Save image", drag-to-desktop, the video download button, picture-in-picture),
// but nothing in a browser can stop a screenshot or someone reading the network tab. Injected at display time in
// SiteFrame, so it covers every template and can't be edited away in the page.

const MARK = "data-storyly-nodl";

const CSS = `<style ${MARK}>
  img,video,canvas,[data-storyly-media]{-webkit-touch-callout:none!important;-webkit-user-drag:none;-khtml-user-drag:none;user-drag:none}
</style>`;

// Runs inside the sandboxed page. No backticks / ${} here — the template is a String.raw document.
const SCRIPT =
  "<script " +
  MARK +
  ">(function(){" +
  "var isMedia=function(el){return el&&el.closest&&el.closest('img,video,canvas,picture,[data-storyly-media]');};" +
  "var stop=function(e){if(isMedia(e.target)){e.preventDefault();return false;}};" +
  "document.addEventListener('contextmenu',stop,{capture:true});" +
  "document.addEventListener('dragstart',function(e){if(e.target&&(e.target.tagName==='IMG'||isMedia(e.target)))e.preventDefault();},{capture:true});" +
  "var guard=function(root){" +
  "(root.querySelectorAll?root.querySelectorAll('img'):[]).forEach(function(i){i.setAttribute('draggable','false');});" +
  "(root.querySelectorAll?root.querySelectorAll('video'):[]).forEach(function(v){" +
  "try{v.setAttribute('controlsList','nodownload noremoteplayback noplaybackrate');v.setAttribute('disablePictureInPicture','');v.disablePictureInPicture=true;v.setAttribute('oncontextmenu','return false');}catch(_){}" +
  "});};" +
  "var run=function(){guard(document);};" +
  "if(document.readyState!=='loading')run();else document.addEventListener('DOMContentLoaded',run);" +
  "try{new MutationObserver(function(m){m.forEach(function(r){r.addedNodes&&r.addedNodes.forEach(function(n){if(n.nodeType===1)guard(n);});});}).observe(document.documentElement,{childList:true,subtree:true});}catch(_){}" +
  "})();</script>";

export function withNoDownload(html: string): string {
  if (html.includes(MARK)) return html;
  const inject = CSS + SCRIPT;
  return html.includes("</body>") ? html.replace("</body>", inject + "</body>") : html + inject;
}
