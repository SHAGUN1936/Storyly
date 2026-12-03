// Dropdown lists and fixed values used by both the browser and the server.

/** Categories admins can publish official templates in. */
export const TEMPLATE_CATEGORIES = [
  // How the wish is made
  "Single Page",
  "Flip Book",
  "Scrapbook",
  "Website",
  "Video",
  "Story",
  // What it is for
  "Birthday",
  "Love",
  "Friendship",
  "Sorry",
  "Thank You",
  "Memories",
] as const;

/** Builders get a few extra categories on top of the admin ones. */
export const BUILDER_CATEGORIES = [...TEMPLATE_CATEGORIES, "Greeting"] as const;

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];
export type BuilderCategory = (typeof BUILDER_CATEGORIES)[number];

/** Longest allowed "made for" name on a page. */
export const RECIPIENT_MAX = 80;

/** Longest wish a visitor can send from a page. */
export const WISH_MAX = 1000;

/** Largest photo/video a user can upload. */
export const UPLOAD_MAX_BYTES = 100 * 1024 * 1024;

/** Sound files people have. Some come without a type, or as video (WhatsApp's .mpeg on Windows). */
export const AUDIO_ACCEPT = "audio/*,.mp3,.mpeg,.mpga,.m4a,.aac,.ogg,.oga,.opus,.wav,.weba,.webm,.amr,.3gp,.mp4,.flac";

/** Photo and video types accepted by the upload endpoint. */
export const UPLOAD_EXTENSIONS = /\.(jpe?g|png|gif|webp|mp4|mov|webm)$/i;
