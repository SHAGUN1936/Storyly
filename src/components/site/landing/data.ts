// Fixed copy for the landing page sections. (FAQs, testimonials and numbers are edited in Admin → Website.)

import type { MiniDesign } from "./mini-pages";

/** "How it works": one card per step, with a short explanation and what you can do in it. */
export const STEPS = [
  {
    title: "Pick a wish style",
    text: "A single page, a flip book, a scrapbook, a little website, a video or a story. Every design is a complete wish, ready to fill in.",
    points: ["Filter by style or occasion", "Preview on phone and desktop", "Free and premium designs"],
  },
  {
    title: "Make it yours",
    text: "Open it in the editor and click anything to change it: names, messages, photos, fonts and colours. What you see is exactly what they will see.",
    points: ["Type straight onto the page", "Upload photos and videos", "Undo anything, any time"],
  },
  {
    title: "Add the magic",
    text: "Bring it to life with animations, a favourite song, a countdown to the big day and a photo album. Then check how it looks on a phone.",
    points: ["Animations on open or on scroll", "Music, countdown, gallery", "Separate phone layout"],
  },
  {
    title: "Send it",
    text: "Publish in one click. You get a short link for WhatsApp or your Instagram story, and a QR code for a gift or card. Edit later and the same link updates.",
    points: ["Short, clean link", "QR code for gifts", "Change it after sharing"],
  },
];

// Each style of wish deep-links into the Marketplace and shows a sample design
export const WISH_STYLES: Array<{ name: string; text: string; href: string; design: MiniDesign }> = [
  { name: "Single page wishes", text: "One sweet screen that says it all", href: "/marketplace/single-page", design: "single" },
  { name: "Flip book wishes", text: "Memories they turn page by page", href: "/marketplace/flip-book", design: "flipbook" },
  { name: "Scrapbook wishes", text: "Taped photos, notes and little keepsakes", href: "/marketplace/scrapbook", design: "scrapbook" },
  { name: "Website wishes", text: "A whole little site made for one person", href: "/marketplace/website", design: "website" },
  { name: "Video wishes", text: "Your video, framed like a premiere", href: "/marketplace/video", design: "video" },
  { name: "Story wishes", text: "Tall, tappable and made for phones", href: "/marketplace/story", design: "story" },
];
