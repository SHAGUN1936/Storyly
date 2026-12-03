// Songs chosen from a phone or computer (or a free one from the search): only the part that plays, as an MP3.
// They are kept in the database, encrypted (they can be someone's voice), and played from /api/songs/<id>.
// A saved song never changes: trimming another part saves a new one.

import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { SONG_MAX_BYTES, songPath } from "@/lib/song";

/** How many one account can save: songs take up most of the database. */
const MAX_SONGS = { user: 30, builder: 60, admin: 300, superadmin: 300 };

/** MP3 files start with a tag ("ID3") or straight away with a frame. */
const isMp3 = (b: Uint8Array) =>
  (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2);

/** Saves a song and returns its address. */
export async function saveSong(user: { id: string; role: keyof typeof MAX_SONGS }, data: Uint8Array<ArrayBuffer>) {
  if (!data.length) throw new HttpError(400, "No song chosen");
  if (data.length > SONG_MAX_BYTES) throw new HttpError(413, "This part is too long. Choose a shorter one.");
  if (!isMp3(data)) throw new HttpError(400, "This sound couldn't be used. Please try another song.");
  if ((await db.song.count({ where: { userId: user.id } })) >= MAX_SONGS[user.role]) {
    throw new HttpError(400, "You have saved as many songs as you can. Search for one, or use a song's link instead.");
  }
  // Hard to guess: anyone with the address can play the song
  const id = randomBytes(18).toString("base64url");
  await db.song.create({ data: { id, userId: user.id, data } });
  return songPath(id);
}

/**
 * The songs read last, up to about 40 MB. A phone asks for a song in many small parts, and each would otherwise
 * read and decrypt all of it again.
 */
const recent = new Map<string, Uint8Array<ArrayBuffer>>();
const RECENT_BYTES = 40 * 1024 * 1024;

export async function readSong(id: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const bytes = recent.get(id) ?? (await db.song.findUnique({ where: { id }, select: { data: true } }))?.data;
  if (!bytes) return null;
  recent.delete(id);
  recent.set(id, bytes); // the latest one last
  let total = 0;
  for (const song of recent.values()) total += song.length;
  for (const [other, song] of recent) {
    if (total <= RECENT_BYTES || other === id) break;
    recent.delete(other);
    total -= song.length;
  }
  return bytes;
}
