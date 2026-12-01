"use client";

// Choose a page's song: a file from the phone or computer (WhatsApp audio too), or search (Apple's 30-second clips
// or full free songs). A pasted link works too.
//   Files and free songs are trimmed first; only the chosen part is saved on this site (see lib/song-file).
//   Apple's clips and links play from where they are. Their part is kept in the value (see lib/song).
// Used in the simple editor, and in the advanced one's Music and Features panels.

import { ArrowLeft, Music, Pause, Play, RefreshCw, Search, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { SongTrimmer } from "@/components/app/song-trimmer";
import { Spinner } from "@/components/ui/loader";
import { AUDIO_ACCEPT } from "@/lib/constants";
import { clock, DEFAULT_VOLUME, parseSong, SONG_MOODS, songValue, type Song } from "@/lib/song";
import { fetchSong, lengthOf, readSongFile, saveSongPart, songPeaks, type Sound } from "@/lib/song-file";
import { cn } from "@/lib/utils";
// Only its type: the rest runs on the server
import type { MusicSource, Track } from "@/server/music";

const SOURCES: { id: MusicSource; label: string }[] = [
  { id: "apple", label: "Songs · 30s clips" },
  { id: "free", label: "Full · free" },
];

/**
 * What would be lost if the editor closed the picker now. Editors freeze everything else until it is "" again.
 *   choosing  another song is being looked for; "Keep the current song" goes back
 *   unsaved   a song is being read, trimmed or saved
 */
export type SongStep = "" | "choosing" | "unsaved";

/** A song being trimmed, before it is saved. */
type Draft = { url: string; sound: Sound } & Pick<Song, "title" | "link" | "name">;

const bigButton =
  "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border px-2 py-2 text-center text-sm font-medium";
const quietButton =
  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-50";

const Problem = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="text-sm text-red-700">
    {children}
  </p>
);

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url).catch(() => {
    throw new Error("Couldn't search just now. Check your internet and try again.");
  });
  const data = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new Error(data.message || "Something went wrong. Please try again.");
  return data;
}

export function SongPicker({
  value,
  onChange,
  onStep,
}: {
  value: string;
  onChange: (value: string) => void;
  /** Must stay the same function, like a state setter. */
  onStep?: (step: SongStep) => void;
}) {
  const song = parseSong(value);
  const [draft, setDraftState] = useState<Draft | null>(null);
  const [changing, setChanging] = useState(false);
  const [reading, setReading] = useState(false);
  const draftUrl = useRef("");

  const setDraft = (next: Draft | null) => {
    if (draftUrl.current && draftUrl.current !== next?.url) URL.revokeObjectURL(draftUrl.current);
    draftUrl.current = next?.url ?? "";
    setDraftState(next);
  };
  useEffect(() => () => URL.revokeObjectURL(draftUrl.current), []);

  const step: SongStep = draft || reading ? "unsaved" : song && changing ? "choosing" : "";
  useEffect(() => {
    onStep?.(step);
    return () => onStep?.("");
  }, [step, onStep]);

  const choose = (next: Song) => {
    onChange(songValue(next));
    setDraft(null);
    setChanging(false);
  };

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 p-3" data-song-picker>
      {draft ? (
        <TrimDraft key={draft.url} draft={draft} onSaved={choose} onBack={() => setDraft(null)} />
      ) : song && !changing ? (
        <ChosenSong
          key={song.url}
          song={song}
          onChange={(next) => onChange(songValue(next))}
          onReplace={() => setChanging(true)}
          onRemove={() => onChange("")}
        />
      ) : (
        <FindSong
          onPick={choose}
          onDraft={setDraft}
          onReading={setReading}
          onKeep={song ? () => setChanging(false) : undefined}
        />
      )}
    </div>
  );
}

// ---------- Finding a song ----------

function FindSong({
  onPick,
  onDraft,
  onReading,
  onKeep,
}: {
  onPick: (song: Song) => void;
  onDraft: (draft: Draft) => void;
  /** Whether a song is being read. */
  onReading: (reading: boolean) => void;
  /** Goes back to the song chosen before. */
  onKeep?: () => void;
}) {
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  async function attempt(id: string, run: () => Promise<void>) {
    setBusy(id);
    onReading(true);
    setError("");
    try {
      await run();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy("");
    onReading(false);
  }

  async function open(file: Blob, details: Omit<Draft, "url" | "sound">) {
    const url = URL.createObjectURL(file);
    try {
      const sound = await readSongFile(file, url);
      if (alive.current) return onDraft({ ...details, url, sound });
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }
    URL.revokeObjectURL(url); // closed in the meantime
  }

  const use = (track: Track) =>
    attempt(`use-${track.id}`, async () => {
      const name = [track.title, track.artist].filter(Boolean).join(" · ");
      // A song that needs no credit shows none on the page
      const details = track.credit ? { title: name, link: track.link } : { title: "", link: "", name };
      if (track.id.startsWith("apple:")) {
        onPick({ url: track.url, start: 0, end: 0, volume: DEFAULT_VOLUME, ...details });
      } else {
        await open(await fetchSong(await soundOf(track)), details);
      }
    });

  return (
    // Nothing else can be pressed while a song is being read
    <div className="space-y-3" inert={!!busy}>
      <div className="grid grid-cols-2 gap-2">
        <label
          className={cn(
            bigButton,
            "border-dashed border-zinc-300 text-zinc-900 focus-within:border-zinc-900 hover:border-zinc-900",
            busy && "pointer-events-none opacity-60",
          )}
        >
          {busy === "file" ? <Spinner className="size-4" /> : <Upload size={16} className="shrink-0" aria-hidden />}
          {busy === "file" ? "Reading…" : "Choose a song"}
          <input
            type="file"
            accept={AUDIO_ACCEPT}
            className="sr-only"
            disabled={!!busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              // Its name isn't kept: people can see what is saved with a page
              if (file) void attempt("file", () => open(file, { title: "", link: "" }));
            }}
          />
        </label>
        <button
          type="button"
          aria-expanded={searching}
          onClick={() => setSearching(!searching)}
          className={cn(
            bigButton,
            searching
              ? "border-zinc-900 bg-zinc-900 text-white"
              : "border-zinc-300 text-zinc-900 hover:border-zinc-900",
          )}
        >
          <Search size={16} className="shrink-0" aria-hidden />
          {searching ? "Close search" : "Search songs"}
        </button>
      </div>
      {!searching && (
        <p className="text-xs leading-5 text-zinc-500">
          Your own song (MP3, M4A, a WhatsApp audio…) or any song you search for. You choose its part next.
        </p>
      )}
      {error && <Problem>{error}</Problem>}
      {searching && (
        <MusicSearch
          busy={busy}
          onUse={use}
          onLink={(url) => onPick({ url, start: 0, end: 0, volume: DEFAULT_VOLUME, title: "", link: "" })}
        />
      )}
      {onKeep && (
        <button type="button" onClick={onKeep} className={quietButton}>
          <ArrowLeft size={14} aria-hidden /> Keep the current song
        </button>
      )}
    </div>
  );
}

/** Songs from the Internet Archive only get their file's address when they are needed. */
const soundOf = async (track: Track) =>
  track.url || (await getJson<{ url: string }>(`/api/music/resolve?id=${encodeURIComponent(track.id)}`)).url;

function MusicSearch({
  busy,
  onUse,
  onLink,
}: {
  busy: string;
  onUse: (track: Track) => void;
  onLink: (url: string) => void;
}) {
  const [source, setSource] = useState<MusicSource>("apple");
  const [query, setQuery] = useState("");
  const [mood, setMood] = useState<string>(SONG_MOODS[0].search);
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [again, setAgain] = useState(0);
  const latest = useRef(0);
  const list = useRef<HTMLUListElement>(null);

  // One song at a time
  const audio = useRef<HTMLAudioElement | null>(null);
  const [heard, setHeard] = useState({ id: "", playing: false });
  const stop = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    setHeard({ id: "", playing: false });
  }, []);
  useEffect(() => () => audio.current?.pause(), []);

  const typed = query.trim();
  const isLink = /^https?:/i.test(typed);
  const words = isLink ? "" : typed || mood;

  useEffect(() => {
    const turn = ++latest.current;
    if (!words) {
      setLoading(false);
      return;
    }
    // A short wait while typing
    const timer = setTimeout(
      async () => {
        setLoading(true);
        setError("");
        try {
          const { results } = await getJson<{ results: Track[] }>(
            `/api/music/search?${new URLSearchParams({ q: words, source })}`,
          );
          // An older, slower answer must not replace a newer one
          if (turn !== latest.current) return;
          setTracks(results);
          list.current?.scrollTo({ top: 0 });
        } catch (err) {
          if (turn === latest.current) setError((err as Error).message);
        }
        if (turn === latest.current) setLoading(false);
      },
      words === mood ? 0 : 600,
    );
    return () => clearTimeout(timer);
  }, [words, mood, source, again]);

  function listen(track: Track) {
    if (heard.id === track.id) return stop();
    stop();
    const a = new Audio();
    audio.current = a;
    setHeard({ id: track.id, playing: false });
    const mine = () => audio.current === a;
    const failed = () => {
      if (!mine()) return;
      stop();
      setError("This song couldn't be played. Please try another one.");
    };
    a.onplaying = () => mine() && setHeard({ id: track.id, playing: true });
    a.onended = () => mine() && stop();
    const start = (url: string) => {
      if (!mine()) return;
      a.src = url;
      a.play().catch((err: Error) => err.name !== "AbortError" && failed());
    };
    setError("");
    // Straight away when its address is known: phones only allow sound right after a tap
    if (track.url) start(track.url);
    else soundOf(track).then(start, failed);
  }

  function pickLink() {
    if (parseSong(typed)) onLink(typed.split("#")[0]);
    else setError("Use a link to an audio file that starts with https://");
  }

  const change = (run: () => void) => {
    stop();
    setTracks(null);
    setError("");
    run();
  };

  return (
    <div className="space-y-2.5" data-music-search>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1" role="group" aria-label="Kind of song">
        {SOURCES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={source === s.id}
            onClick={() => source !== s.id && change(() => setSource(s.id))}
            className={cn(
              "h-9 cursor-pointer rounded-md text-xs font-medium",
              source === s.id ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          {/* 16px on phones: they zoom into anything smaller */}
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // it may sit inside a form
              if (isLink) pickLink();
            }}
            placeholder="Song, singer or a link"
            aria-label="Search songs"
            className="h-10 w-full rounded-lg border border-zinc-200 bg-white pr-3 pl-9 text-base text-zinc-900 outline-hidden focus:border-zinc-900 sm:text-sm"
          />
        </div>
        {isLink && (
          <button
            type="button"
            onClick={pickLink}
            className="h-10 shrink-0 cursor-pointer rounded-lg bg-zinc-900 px-3 text-xs font-semibold text-white"
          >
            Use link
          </button>
        )}
      </div>
      <div className="-mx-3 flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-3">
        {SONG_MOODS.map((m) => {
          const on = !typed && mood === m.search;
          return (
            <button
              key={m.label}
              type="button"
              aria-pressed={on}
              onClick={() =>
                change(() => {
                  setQuery("");
                  setMood(m.search);
                  setAgain((n) => n + 1);
                })
              }
              className={cn(
                "h-8 shrink-0 cursor-pointer rounded-full border px-3 text-xs font-medium",
                on ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-700 hover:border-zinc-900",
              )}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start justify-between gap-2">
          <Problem>{error}</Problem>
          {!isLink && (
            <button type="button" onClick={() => setAgain((n) => n + 1)} className={cn(quietButton, "-my-2 shrink-0")}>
              <RefreshCw size={13} aria-hidden /> Try again
            </button>
          )}
        </div>
      )}
      {loading && !tracks && (
        <p className="flex items-center justify-center gap-2 py-5 text-sm text-zinc-500">
          <Spinner className="size-4" /> Searching…
        </p>
      )}
      {tracks && !tracks.length && !loading && !error && (
        <p className="py-3 text-center text-sm text-zinc-600">No songs found. Try other words.</p>
      )}
      {!!tracks?.length && !isLink && (
        <ul
          ref={list}
          aria-busy={loading}
          className={cn("-mx-1 max-h-72 overflow-y-auto overscroll-contain", loading && "opacity-50")}
        >
          {tracks.map((track) => (
            <li key={track.id} className="flex items-center gap-2.5 rounded-lg p-1 hover:bg-zinc-50">
              <button
                type="button"
                aria-label={`${heard.id === track.id ? "Stop" : "Listen to"} ${track.title}`}
                onClick={() => listen(track)}
                className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md bg-zinc-900 text-white"
              >
                {track.artwork && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={track.artwork}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 size-full object-cover opacity-60"
                  />
                )}
                <span className="relative">
                  {heard.id !== track.id ? (
                    <Play size={16} aria-hidden />
                  ) : heard.playing ? (
                    <Pause size={16} aria-hidden />
                  ) : (
                    <Spinner className="size-4" />
                  )}
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900">{track.title}</p>
                <p className="truncate text-xs text-zinc-500">
                  {[track.artist, source === "free" && track.duration > 0 && clock(track.duration), track.licence]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <button
                type="button"
                disabled={!!busy}
                aria-label={`Use ${track.title}`}
                onClick={() => {
                  stop();
                  onUse(track);
                }}
                className="h-9 shrink-0 cursor-pointer rounded-lg bg-zinc-900 px-3 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {busy === `use-${track.id}` ? <Spinner className="size-4" /> : "Use"}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs leading-5 text-zinc-500">
        {source === "apple"
          ? "30-second clips that play from Apple Music. The page shows the song's name with a link to it."
          : "Full songs that are free to use. The page shows a credit only for CC BY and CC BY-SA songs, which need one."}
      </p>
    </div>
  );
}

// ---------- Choosing the part, and how loud ----------

function SongTitle({ children, name }: { children?: ReactNode; name: string }) {
  return (
    <div className="flex items-center gap-1">
      <p className="flex min-w-0 flex-1 items-center gap-1.5 text-sm font-medium text-zinc-900">
        <Music size={14} className="shrink-0" aria-hidden />
        <span className="truncate">{name || "Your song"}</span>
      </p>
      {children}
    </div>
  );
}

function Volume({ value, onChange }: { value: number; onChange: (volume: number) => void }) {
  return (
    <label className="flex items-center gap-3 text-xs font-medium text-zinc-700">
      Volume
      <input
        type="range"
        min={5}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-8 min-w-0 flex-1 cursor-pointer accent-zinc-900"
      />
      <span className="w-9 shrink-0 text-right tabular-nums">{value}%</span>
    </label>
  );
}

/** A file or a free song: trimmed, then saved. */
function TrimDraft({ draft, onSaved, onBack }: { draft: Draft; onSaved: (song: Song) => void; onBack: () => void }) {
  const { url, sound, ...details } = draft;
  const length = sound.buffer.duration;
  const [part, setPart] = useState({ start: 0, end: length });
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  /** Percent done, or null when nothing is being saved. */
  const [saving, setSaving] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function save() {
    setSaving(0);
    setError("");
    try {
      const saved = await saveSongPart(sound.buffer, part.start, part.end, setSaving);
      onSaved({ url: saved, start: 0, end: 0, volume, ...details });
    } catch (err) {
      setError((err as Error).message);
      setSaving(null);
    }
  }

  return (
    <>
      <SongTitle name={details.name || details.title}>
        <button type="button" onClick={onBack} disabled={saving !== null} className={quietButton}>
          Other song
        </button>
      </SongTitle>
      <div inert={saving !== null} className={cn(saving !== null && "opacity-60")}>
        <SongTrimmer
          url={url}
          length={length}
          peaks={sound.peaks}
          {...part}
          volume={volume}
          quiet={saving !== null}
          onChange={(start, end) => setPart({ start, end })}
        />
        <Volume value={volume} onChange={setVolume} />
      </div>
      <p className="text-xs leading-5 text-zinc-500">
        Play it, then drag the two handles, or press Start here and End here as you listen. It fades in and out softly.
      </p>
      {error && <Problem>{error}</Problem>}
      <button
        type="button"
        onClick={() => void save()}
        disabled={saving !== null}
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-zinc-900 text-sm font-semibold text-white hover:bg-zinc-800 disabled:cursor-default disabled:opacity-80"
      >
        {saving !== null && <Spinner className="size-4" />}
        {saving === null ? "Use this part" : saving < 100 ? `Getting it ready… ${saving}%` : "Saving…"}
      </button>
    </>
  );
}

/** The page's song. Its part can still be changed. */
function ChosenSong({
  song,
  onChange,
  onReplace,
  onRemove,
}: {
  song: Song;
  onChange: (song: Song) => void;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const [length, setLength] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [peaks, setPeaks] = useState<number[] | null>(null);

  useEffect(() => {
    const closed = new AbortController();
    const open = () => !closed.signal.aborted;
    lengthOf(song.url, closed.signal).then(
      (seconds) => {
        if (!open()) return;
        setLength(seconds);
        // Without it there are plain bars, and the handles still work. A long song would use too much memory
        if (seconds && seconds < 8 * 60) {
          songPeaks(song.url, closed.signal).then(
            (found) => open() && setPeaks(found),
            () => {},
          );
        }
      },
      () => open() && setFailed(true),
    );
    return () => closed.abort();
  }, [song.url]);

  return (
    <>
      <SongTitle name={song.name || song.title}>
        <button type="button" onClick={onReplace} className={quietButton}>
          Change
        </button>
        <button type="button" onClick={onRemove} aria-label="Remove song" className={quietButton}>
          <Trash2 size={15} aria-hidden />
        </button>
      </SongTitle>
      {length === null && !failed && <p className="text-xs text-zinc-500">Loading song…</p>}
      {failed && <Problem>This song can&apos;t be played. Choose another one.</Problem>}
      {!!length && (
        <SongTrimmer
          url={song.url}
          length={length}
          peaks={peaks}
          start={song.start}
          end={song.end}
          volume={song.volume}
          // An end at the very end is saved as 0: "play it all"
          onChange={(start, end) => onChange({ ...song, start, end: end >= length - 0.2 ? 0 : end })}
        />
      )}
      <Volume value={song.volume} onChange={(volume) => onChange({ ...song, volume })} />
    </>
  );
}
