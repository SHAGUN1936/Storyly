// Brand details used across the website, share pages and emails. Edit these first.

export const siteConfig = {
  name: "Storyly",
  tagline: "Cute wishes people keep",
  description:
    "Make cute, animated wishes: single pages, flip books, scrapbooks, mini websites, video and story-style wishes. Add your photos, words and music, then share with a link or QR code.",
  supportEmail: "agrawalvishal617@gmail.com",
};

/** Live address of the site. QR codes and share links always point here, even when running locally. */
const PUBLIC_SITE_URL = "https://storyly-rosy.vercel.app";

/**
 * Where a shared page is: /for/riya-sharma-k3x9… The name shows who it is for, and the code after it keeps the link
 * private, because a name alone could be guessed. Links and QR codes shared earlier (/watch/…) still open.
 */
export const SHARE_PATH = "/for/";
export const sharePath = (slug: string | null) => `${SHARE_PATH}${slug ?? ""}`;

/** Public address of the site, used in share links and QR codes. NEXT_PUBLIC_SITE_URL overrides it. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function siteUrl(_requestOrigin?: string) {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (fromEnv || PUBLIC_SITE_URL).replace(/\/+$/, "");
}
