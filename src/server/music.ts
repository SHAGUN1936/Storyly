// Song search. No API keys needed.
//   apple → any song, as Apple's 30-second clip. It plays from Apple and is never copied.
//   free  → full songs anyone may use (Openverse, then the Internet Archive). They can be trimmed and saved.

import "server-only";
import { HttpError } from "@/lib/http";
import { SONG_MOODS } from "@/lib/song";

/** Some music sites refuse requests that don't say where they found the link. */
const HEADERS = { "User-Agent": "MusicSearch/1.0 (links from https://api.openverse.org)", Accept: "application/json" };
const UNAVAILABLE = "Music search is unavailable right now. Please try again.";

export type MusicSource = "apple" | "free";

export type Track = {
  id: string;
  title: string;
  artist: string;
  /** The sound. Empty when it is only looked up when needed, with resolveArchiveTrack(). */
  url: string;
  artwork: string;
  /** The song's own page: Apple Music, or where a free song comes from. */
  link: string;
  /** Seconds, or 0 when not known. */
  duration: number;
  /** Free songs: "CC BY", "Public domain"… */
  licence?: string;
  /** The page must show the song's name with a link. */
  credit: boolean;
};

// ---------- Limits ----------

const MINUTE = 60_000;
const uses = new Map<string, number[]>();

/** Music sites limit how often they can be asked. This keeps one person from using it all up (per server). */
export function limitMusic(userId: string, kind: "search" | "song") {
  const key = `${kind}:${userId}`;
  const now = Date.now();
  const last = (uses.get(key) ?? []).filter((time) => now - time < MINUTE);
  if (last.length >= 25) throw new HttpError(429, "That's a lot of songs at once. Please wait a minute and try again.");
  uses.set(key, [...last, now]);
  if (uses.size > 500) for (const [k, times] of uses) if (now - times[times.length - 1] > MINUTE) uses.delete(k);
}

/** Answers are kept for a while, so the same search doesn't ask again. */
const answers = new Map<string, { at: number; tracks: Track[] }>();

async function remember(key: string, find: () => Promise<Track[]>) {
  const known = answers.get(key);
  if (known && Date.now() - known.at < 30 * MINUTE) return known.tracks;
  const tracks = await find();
  answers.delete(key);
  if (tracks.length) answers.set(key, { at: Date.now(), tracks });
  if (answers.size > 300) answers.delete(answers.keys().next().value!);
  return tracks;
}

async function getJson<T>(url: string, errorMessage: string): Promise<T> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(9000) }).catch(() => null);
  if (!res?.ok) throw new HttpError(502, errorMessage);
  return res.json() as Promise<T>;
}

// ---------- Searching ----------

/** "  Tum Hi  Ho!" and "tum hi ho" are the same search. Letters and digits only: the words go inside queries. */
const tidy = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

/** Free music is mostly named in English: what else to look for. */
const ALSO: [RegExp, string][] = [
  [/^(pyaar|pyar|ishq|mohabbat|prem|love|romantic|romance|प्यार|इश्क)$/, "romantic"],
  [/^(hindi|bollywood|filmi|desi|हिंदी)$/, "indian"],
  [/^(punjabi|bhangra|dhol|ਪੰਜਾਬੀ|पंजाबी)$/, "bhangra"],
  [/^(bansuri|बांसुरी)$/, "indian flute"],
  [/^(sufi|qawwali|सूफी)$/, "sufi"],
  [/^(sad|dukhi|maafi|sorry)$/, "sad piano"],
  [/^(janamdin|birthday|जन्मदिन)$/, "happy birthday"],
];
const FILLER = /^(songs?|music|gaana|gana|गाना|the|a|for|and|of|ka|ki|ke)$/;

export async function searchMusic(text: string, source: MusicSource): Promise<Track[]> {
  const query = tidy(text);
  if (!query) return [];
  return remember(`${source}:${query}`, () => (source === "free" ? searchFree(query) : searchApple(query)));
}

async function searchApple(query: string): Promise<Track[]> {
  const params = new URLSearchParams({ term: query, media: "music", entity: "song", country: "IN", limit: "25" });
  const data = await getJson<{ results?: Array<Record<string, unknown>> }>(
    `https://itunes.apple.com/search?${params}`,
    UNAVAILABLE,
  );
  return (data.results ?? [])
    .filter((t) => t.kind === "song" && t.previewUrl)
    .map((t) => ({
      id: `apple:${t.trackId}`,
      title: String(t.trackName || "Song"),
      artist: String(t.artistName || ""),
      url: String(t.previewUrl),
      artwork: String(t.artworkUrl100 || "").replace("100x100", "200x200"),
      link: String(t.trackViewUrl || ""),
      duration: 30,
      credit: true,
    }));
}

async function searchFree(query: string): Promise<Track[]> {
  const words = query.split(" ").filter((word) => !FILLER.test(word));
  const main = words.join(" ") || query;
  const mood = SONG_MOODS.find((m) => tidy(m.search) === query);
  const also = mood?.free ?? ALSO.find(([pattern]) => words.some((word) => pattern.test(word)))?.[1];

  const found = await Promise.allSettled([
    searchOpenverse(mood?.free ?? main),
    also && also !== main && !mood ? searchOpenverse(also) : [],
    searchArchive(mood?.free ?? main),
  ]);
  if (found.every((f) => f.status === "rejected" || !f.value.length) && found.some((f) => f.status === "rejected")) {
    throw new HttpError(502, UNAVAILABLE);
  }
  const seen = new Set<string>();
  return found
    .flatMap((f) => (f.status === "fulfilled" ? f.value : []))
    .filter((track) => {
      const name = `${tidy(track.title)}|${tidy(track.artist)}`;
      return !seen.has(name) && seen.add(name);
    })
    .slice(0, 40);
}

// Licences that allow a song to be used anywhere and shortened. "NC" and "ND" ones don't.
const LICENCES: Record<string, string> = {
  cc0: "CC0",
  pdm: "Public domain",
  by: "CC BY",
  "by-sa": "CC BY-SA",
};
const needsCredit = (licence: string) => licence.startsWith("by");

async function searchOpenverse(query: string): Promise<Track[]> {
  const params = new URLSearchParams({
    q: query,
    category: "music",
    license: Object.keys(LICENCES).join(","),
    mature: "false",
    page_size: "20",
  });
  type Result = Record<"id" | "title" | "creator" | "url" | "license" | "foreign_landing_url", string | undefined> & {
    duration?: number | null;
    filesize?: number | null;
  };
  const data = await getJson<{ results?: Result[] }>(`https://api.openverse.org/v1/audio/?${params}`, UNAVAILABLE);
  return (data.results ?? []).flatMap((t) => {
    const duration = Math.round((t.duration ?? 0) / 1000);
    // Shorter ones are sound effects; larger ones can't be trimmed on a phone
    if (duration < 20 || duration > 720 || (t.filesize ?? 0) > STREAM_MAX_BYTES) return [];
    if (!t.url || !t.license || !LICENCES[t.license] || !isAllowedStreamUrl(t.url)) return [];
    return {
      id: `openverse:${t.id}`,
      title:
        (t.title ?? "")
          .replace(/\.\w{3,4}$/, "")
          .replace(/_+/g, " ")
          .trim()
          .slice(0, 120) || "Song",
      artist: (t.creator ?? "").trim().slice(0, 120),
      // Jamendo's lighter MP3 loads faster
      url: t.url.replace(/([?&]format=)mp32\b/, "$1mp31"),
      artwork: "",
      link: t.foreign_landing_url ?? "",
      duration,
      licence: LICENCES[t.license],
      credit: needsCredit(t.license),
    };
  });
}

const first = (value: unknown) => String((Array.isArray(value) ? value[0] : value) ?? "");

async function searchArchive(query: string): Promise<Track[]> {
  const licences = `licenseurl:(*publicdomain* OR *licenses\\/by\\/* OR *licenses\\/by-sa\\/*)`;
  const q = encodeURIComponent(`(${query}) AND mediatype:(audio) AND format:(MP3) AND ${licences}`);
  const fields = ["identifier", "title", "creator", "licenseurl"].map((name) => `fl[]=${name}`).join("&");
  const data = await getJson<{ response?: { docs?: Array<Record<string, unknown>> } }>(
    `https://archive.org/advancedsearch.php?q=${q}&${fields}&rows=20&page=1&output=json`,
    UNAVAILABLE,
  );
  return (data.response?.docs ?? []).map((doc) => {
    const id = first(doc.identifier);
    const licenceUrl = first(doc.licenseurl);
    const licence = /\/zero\//.test(licenceUrl)
      ? "cc0"
      : /publicdomain/.test(licenceUrl)
        ? "pdm"
        : /by-sa/.test(licenceUrl)
          ? "by-sa"
          : "by";
    return {
      id: `archive:${id}`,
      title: first(doc.title).slice(0, 120) || id,
      artist: first(doc.creator).slice(0, 120),
      url: "",
      artwork: `https://archive.org/services/img/${encodeURIComponent(id)}`,
      link: `https://archive.org/details/${encodeURIComponent(id)}`,
      duration: 0,
      licence: LICENCES[licence],
      credit: needsCredit(licence),
    };
  });
}

/** Finds the MP3 of an Internet Archive item. */
export async function resolveArchiveTrack(id: string) {
  const failed = "Could not load that song. Please try another one.";
  const name = encodeURIComponent(id.replace(/^archive:/, ""));
  const meta = await getJson<{ files?: Array<Record<string, string>> }>(`https://archive.org/metadata/${name}`, failed);
  const songs = (meta.files ?? []).filter((f) => /\.mp3$/i.test(f.name ?? ""));
  const file = songs.find((f) => !(Number(f.size) > STREAM_MAX_BYTES));
  if (!file) throw new HttpError(404, songs.length ? "That recording is too long. Please try another one." : failed);
  // This address keeps working when the Archive moves files between its servers
  return { url: `https://archive.org/download/${name}/${file.name.split("/").map(encodeURIComponent).join("/")}` };
}

// ---------- Reading a song for the editor ----------

/**
 * Where songs may be read from. The editor reads them through this site to draw and trim them, because most music
 * sites don't let other sites do that. Without this list, anyone could make our server open any address.
 */
const STREAM_HOSTS = [
  "mzstatic.com",
  "itunes.apple.com",
  "archive.org",
  "pixabay.com",
  "jamendo.com",
  "newjamendo.com",
  "cdn.freesound.org",
  "upload.wikimedia.org",
];
export const STREAM_MAX_BYTES = 25 * 1024 * 1024;

export function isAllowedStreamUrl(raw: string) {
  try {
    const url = new URL(raw);
    return (
      url.protocol === "https:" &&
      !url.port &&
      !url.username &&
      STREAM_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`))
    );
  } catch {
    return false;
  }
}

/** Opens a song on one of the music sites. Every address it sends us on to must be on the list as well. */
export async function openStream(address: string): Promise<Response> {
  const failed = "Could not load that song. Please try another one.";
  let url = address;
  for (let hop = 0; hop < 5; hop++) {
    if (!isAllowedStreamUrl(url)) throw new HttpError(400, "That address isn't allowed.");
    const res = await fetch(url, {
      headers: { ...HEADERS, Accept: "audio/*,*/*;q=0.5" },
      redirect: "manual",
      signal: AbortSignal.timeout(45_000),
    }).catch(() => null);
    const next = res && res.status >= 300 && res.status < 400 && res.headers.get("location");
    if (next) {
      url = new URL(next, url).toString();
      continue;
    }
    const type = (res?.headers.get("content-type") ?? "").split(";")[0].trim();
    if (
      !res?.ok ||
      !res.body ||
      !/^(audio\/.+|video\/mp4|application\/ogg|(application|binary)\/octet-stream|)$/i.test(type)
    ) {
      throw new HttpError(502, failed);
    }
    if (Number(res.headers.get("content-length")) > STREAM_MAX_BYTES) {
      throw new HttpError(413, "That song is too long. Please try another one.");
    }
    return res;
  }
  throw new HttpError(502, failed);
}
