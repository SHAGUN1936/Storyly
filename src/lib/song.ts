// A chosen song, kept as one link: the file, then which part to play, how loud, and the credit to show.
//   https://…/song.mp3#t=12.5,45&v=70&title=Song%20·%20Artist&link=https://music.apple.com/…
//   /api/songs/<id>#t=0&v=80      one saved on this site, already trimmed (see server/songs)
// Pages read the same format (the site runtime in lib/editor/runtime.ts and the birthday page's own script).

export type Song = {
  url: string;
  /** Seconds. An end of 0 means the whole song. */
  start: number;
  end: number;
  /** 5 to 100. */
  volume: number;
  /** Shown on the page, with the link. Only for songs that need this credit. */
  title: string;
  link: string;
  /** What the editor calls a song that needs no credit. Never shown on the page. */
  name?: string;
};

/** Largest song that can be saved. Vercel refuses requests and answers over 4.5 MB. */
export const SONG_MAX_BYTES = 4_000_000;

export const songPath = (id: string) => `/api/songs/${id}`;

const isWebLink = (value: string) => /^https:\/\/[^\s"'<>#]+$/i.test(value);
const isSavedSong = (value: string) => /^\/api\/songs\/[\w-]{24}$/.test(value);
export const DEFAULT_VOLUME = 80;

/** The saved value as a song, or null when no song is chosen. */
export function parseSong(value: string): Song | null {
  const [url, details = ""] = value.trim().split("#");
  if (!isWebLink(url) && !isSavedSong(url)) return null;
  const params = new URLSearchParams(details);
  const [start, end] = (params.get("t") ?? "").split(",").map((n) => Math.max(0, Number(n) || 0));
  const link = params.get("link") ?? "";
  return {
    url,
    start: start ?? 0,
    end: end > start ? end : 0,
    volume: Math.min(100, Math.max(5, Number(params.get("v")) || DEFAULT_VOLUME)),
    title: params.get("title") ?? "",
    link: /^https:\/\//i.test(link) ? link : "",
    name: params.get("name") ?? "",
  };
}

export function songValue({ url, start, end, volume, title, link, name }: Song) {
  const tenth = (n: number) => Math.round(n * 10) / 10;
  const params = new URLSearchParams();
  if (title) params.set("title", title.slice(0, 160));
  if (link) params.set("link", link.slice(0, 400));
  if (name) params.set("name", name.slice(0, 160));
  // "t" first and not encoded, so it is also a standard media fragment
  return `${url}#t=${tenth(start)}${end ? `,${tenth(end)}` : ""}&v=${volume}${params.size ? `&${params}` : ""}`;
}

/** Quick searches. Free music is found with other words. */
export const SONG_MOODS = [
  { label: "Romantic", search: "romantic hindi", free: "romantic" },
  { label: "Birthday", search: "happy birthday", free: "happy birthday" },
  { label: "Bollywood", search: "bollywood love", free: "indian" },
  { label: "Punjabi", search: "punjabi love", free: "bhangra" },
  { label: "Sorry", search: "sorry hindi", free: "sad piano" },
  { label: "Lo-fi", search: "lofi hindi", free: "lofi" },
  { label: "Piano", search: "romantic piano", free: "piano" },
] as const;

/** 75 -> "1:15" */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
