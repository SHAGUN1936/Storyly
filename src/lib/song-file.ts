// Reads, trims and saves songs, in the browser.
//
// Only the chosen part is sent, as a light MP3 with a soft start and end. It loads quickly, plays on every phone
// (iPhones can't play WhatsApp's .opus files), and is small enough for Vercel, which refuses anything over 4.5 MB.

import { SONG_MAX_BYTES } from "./song";

/** Longest sound that is read whole, in seconds. A longer one needs more memory than phones have. */
const READ_MAX_SECONDS = 15 * 60;
const READ_MAX_BYTES = 60 * 1024 * 1024;
/** Every song becomes this: MP3 doesn't work with the unusual rates some phones use. */
const RATE = 44100;
const BARS = 90;
/** Editors are frozen while a song is read or saved, so nothing may take forever (in milliseconds). */
const LENGTH_WAIT = 20_000;
const READ_WAIT = 90_000;
const SAVE_WAIT = 180_000;

export type Sound = { buffer: AudioBuffer; peaks: number[] };

async function decode(bytes: ArrayBuffer): Promise<Sound> {
  const buffer = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(bytes);
  // How loud each slice is, from 0 to 1, to draw it
  const data = buffer.getChannelData(0);
  const size = Math.max(1, Math.floor(data.length / BARS));
  const peaks = Array.from({ length: BARS }, (_, i) => {
    let peak = 0;
    for (let k = i * size; k < (i + 1) * size; k += 32) peak = Math.max(peak, Math.abs(data[k] ?? 0));
    return peak;
  });
  const loudest = Math.max(...peaks, 0.01);
  return { buffer, peaks: peaks.map((peak) => peak / loudest) };
}

/** How long a sound is, without reading all of it. 0 when the browser can't tell. */
export function lengthOf(url: string, signal?: AbortSignal) {
  return new Promise<number>((resolve, reject) => {
    const audio = new Audio();
    const done = () => {
      audio.onloadedmetadata = audio.onerror = null;
      audio.removeAttribute("src");
      audio.load();
    };
    signal?.addEventListener("abort", done);
    // Some browsers never answer for sounds they can't play
    setTimeout(() => {
      if (!audio.onloadedmetadata) return;
      done();
      reject(new Error("This song can't be played."));
    }, LENGTH_WAIT);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      resolve(Number.isFinite(audio.duration) ? audio.duration : 0);
      done();
    };
    audio.onerror = () => {
      done();
      reject(new Error("This song can't be played."));
    };
    audio.src = url;
  });
}

/** Reads a song file to trim it. `url` is the same file's address in this browser. */
export async function readSongFile(file: Blob, url: string): Promise<Sound> {
  if (file.size > READ_MAX_BYTES) throw new Error("This file is too large (60 MB at most). Try it as an MP3.");
  // It may still be readable when the browser can't say how long it is
  if ((await lengthOf(url).catch(() => 0)) > READ_MAX_SECONDS) {
    throw new Error("This sound is too long. Choose one of 15 minutes or less.");
  }
  try {
    return await decode(await file.arrayBuffer());
  } catch {
    throw new Error("This sound couldn't be read here. Try it as an MP3 or M4A.");
  }
}

/** Gets a song from a music site: straight from there if it allows that, otherwise through this site. */
export async function fetchSong(url: string, signal = AbortSignal.timeout(READ_WAIT)): Promise<Blob> {
  try {
    return await readSong(url, signal);
  } catch (err) {
    if (signal.aborted) throw new Error("This song is taking too long. Check your internet and try again.");
    if (err instanceof TypeError) throw new Error("Could not load that song. Check your internet and try again.");
    throw err;
  }
}

async function readSong(url: string, signal: AbortSignal) {
  let res = await fetch(url, { signal }).catch(() => null);
  signal.throwIfAborted();
  if (!res?.ok && /^https:/.test(url)) {
    res = await fetch(`/api/music/stream?url=${encodeURIComponent(url)}`, { signal });
  }
  if (!res?.ok) {
    const problem = (await res?.json().catch(() => null)) as { message?: string } | null | undefined;
    throw new Error(problem?.message || "Could not load that song. Please try another one.");
  }
  return res.blob();
}

/** How loud each slice of a saved song is, to draw it. */
export async function songPeaks(url: string, signal: AbortSignal) {
  return (await decode(await (await fetchSong(url, signal)).arrayBuffer())).peaks;
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

/** The part from `start` to `end` as an MP3, fading in and out so that repeating it isn't abrupt. */
async function toMp3(buffer: AudioBuffer, start: number, end: number, onProgress: (percent: number) => void) {
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const from = Math.floor(start * RATE);
  const length = Math.min(buffer.length, Math.floor(end * RATE)) - from;
  const stereo = buffer.numberOfChannels > 1;
  // The best quality that fits. One channel needs less
  const fits = (kbps: number) => ((length / RATE) * kbps * 1000) / 8 < SONG_MAX_BYTES * 0.99;
  const kbps = (stereo ? [128, 112, 96, 80, 64] : [96, 80, 64, 48]).find(fits);
  if (!kbps) throw new Error("This part is too long to save. Choose about 8 minutes or less.");

  const fadeIn = Math.min(length / 4, RATE * 0.6);
  const fadeOut = Math.min(length / 3, RATE * 2);
  const channel = (index: number, at: number, size: number) => {
    const data = buffer.getChannelData(index).subarray(from + at, from + at + size);
    return Int16Array.from(data, (value, i) => {
      const fade = Math.min(1, (at + i) / fadeIn, (length - at - i) / fadeOut);
      return Math.max(-1, Math.min(1, value * fade)) * 32767;
    });
  };
  const encoder = new Mp3Encoder(stereo ? 2 : 1, RATE, kbps);
  const parts: BlobPart[] = [];
  const add = (chunk: Uint8Array) => chunk.length && parts.push(new Uint8Array(chunk));
  // A little at a time, so the screen doesn't freeze
  const step = 1152 * 60;
  for (let at = 0; at < length; at += step) {
    const size = Math.min(step, length - at);
    add(encoder.encodeBuffer(channel(0, at, size), stereo ? channel(1, at, size) : undefined));
    onProgress(Math.round((at / length) * 100));
    await pause();
  }
  add(encoder.flush());
  onProgress(100);
  return new Blob(parts, { type: "audio/mpeg" });
}

/** Saves a part of a song on this site and returns its address. `onProgress` gets 0 to 100, then it is being sent. */
export async function saveSongPart(
  buffer: AudioBuffer,
  start: number,
  end: number,
  onProgress: (percent: number) => void,
): Promise<string> {
  const body = await toMp3(buffer, start, end, onProgress);
  const res = await fetch("/api/songs", {
    method: "POST",
    headers: { "Content-Type": "audio/mpeg" },
    body,
    signal: AbortSignal.timeout(SAVE_WAIT),
  }).catch(() => {
    throw new Error("The song couldn't be sent. Check your internet and try again.");
  });
  const saved = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
  if (!res.ok || !saved.url) throw new Error(saved.message || "The song couldn't be saved. Please try again.");
  return saved.url;
}
