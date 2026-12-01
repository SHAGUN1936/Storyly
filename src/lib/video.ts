// Uploaded videos are kept as they are, and pages play a lighter copy made by Cloudinary.
//
// Videos from cameras can need 30 Mbps. Until enough of one has loaded, only its first picture is shown, so it looks
// stuck like a photo. The copy has about the same look and is many times smaller. Only what is shown is changed,
// never what is saved, so older pages get it too.

/** At most 1600 pixels on the longer side, in good quality, and in the one format every phone plays. */
const LIGHT = "c_limit,h_1600,w_1600/q_auto:best/vc_h264/";

/** A Cloudinary video that hasn't been changed yet: "…/video/upload/v123/folder/name.mp4". */
const ORIGINAL = String.raw`(https://res\.cloudinary\.com/[\w-]+/video/upload/)(v\d+/[^\s"'<>?#]+)\.(?:mp4|mov|webm)`;

/** The lighter copy's address. Other addresses stay the same. */
export const lightVideo = (url: string) => url.replace(new RegExp(`^${ORIGINAL}$`, "i"), `$1${LIGHT}$2.mp4`);

/** If a copy can't be made or played, the original is. */
const FALLBACK = `<script>addEventListener("error",function(e){var v=e.target;if(v&&v.tagName==="SOURCE")v=v.parentNode;if(!v||v.tagName!=="VIDEO")return;var src=v.currentSrc||v.src;if(src.indexOf("${LIGHT}")<0)return;v.src=src.replace("${LIGHT}","");if(!v.controls||v.autoplay){var p=v.play();if(p)p.catch(function(){})}},true)</script>`;

/** A page, with its videos' lighter copies. Only where a video is played from: its pictures and texts stay. */
export function withLightVideos(html: string) {
  const played = new RegExp(`((?:\\ssrc|\\sdata-storyly-video-src)\\s*=\\s*["'])${ORIGINAL}(?=["'])`, "gi");
  const light = html.replace(played, `$1$2${LIGHT}$3.mp4`);
  if (light === html) return html;
  return /<head\b[^>]*>/i.test(light)
    ? light.replace(/<head\b[^>]*>/i, (head) => head + FALLBACK)
    : light.replace(/^(\s*<!doctype[^>]*>)?/i, (start) => start + FALLBACK);
}
