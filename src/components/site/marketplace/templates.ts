// Marketplace tabs and how they map to template categories in the database.

export type MarketplaceCategory =
  | "single-page"
  | "flip-book"
  | "scrapbook"
  | "website"
  | "video"
  | "story"
  | "birthday"
  | "love"
  | "more";

/** Tabs of /marketplace: "" is All, the rest are /marketplace/<category>. */
export const MARKETPLACE_TABS: { path: "" | MarketplaceCategory; label: string }[] = [
  { path: "", label: "All" },
  { path: "single-page", label: "Single page" },
  { path: "flip-book", label: "Flip book" },
  { path: "scrapbook", label: "Scrapbook" },
  { path: "website", label: "Website" },
  { path: "video", label: "Video" },
  { path: "story", label: "Story" },
  { path: "birthday", label: "Birthday" },
  { path: "love", label: "Love" },
  { path: "more", label: "More wishes" },
];

/** Database categories shown under each tab. */
export const TAB_CATEGORIES: Record<MarketplaceCategory, string[]> = {
  "single-page": ["Single Page"],
  "flip-book": ["Flip Book"],
  scrapbook: ["Scrapbook"],
  website: ["Website"],
  video: ["Video"],
  story: ["Story"],
  birthday: ["Birthday"],
  love: ["Love"],
  more: ["Friendship", "Sorry", "Thank You", "Memories", "Greeting"],
};
