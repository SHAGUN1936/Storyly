"use client";

// Choose a page's song: upload your own, or search (30-second clips or full free music). A pasted link works too.
// Then pick the part to play on its waveform and how loud it is. The value is one link (see lib/song).
// Used in the page form and in the editor.

import { Music, Pause, Play, Search, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui/loader";
import { AUDIO_ACCEPT } from "@/lib/constants";
import { clock, parseSong, SONG_MOODS, songValue, type Song } from "@/lib/song";
import { cn } from "@/lib/utils";

const SOURCES = [
  { id: "itunes", label: "Popular · 30s" },
  { id: "archive", label: "Full · free" },
] as const;
type Source = (typeof SOURCES)[number]["id"];

type Track = { id: string; title: string; artist: string; url: string; artwork: string; link?: string };

/** Shortest part that can be chosen, in seconds. */
const MIN_PART = 3;
const BARS = 90;
/** Longer files are not drawn as a waveform: decoding them would freeze a phone. */
const WAVE_MAX_BYTES = 12 * 1024 * 1024;

const input =
  "h-9 w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-hidden focus:border-zinc-900";
const chip = "rounded-full border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-900";

/** Plays one sound at a time; `part` keeps it inside a stretch of the song. */
function usePlayer() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState("");

  const stop = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    setPlaying("");
  }, []);
  useEffect(() => stop, [stop]);

  function play(id: string, url: string, part?: { start: number; end: number; volume: number }) {
    stop();
    const a = new Audio(url);
    audio.current = a;
    setPlaying(id);
    if (part) {
      a.volume = part.volume / 100;
      a.addEventListener("loadedmetadata", () => (a.currentTime = part.start));
      a.addEventListener("timeupdate", () => part.end && a.currentTime >= part.end && audio.current === a && stop());
    }
    const done = () => audio.current === a && stop();
    a.addEventListener("ended", done);
    a.addEventListener("error", done);
    a.play().catch(done);
  }
  return { playing, play, stop };
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new Error(data.message || "Something went wrong. Please try again.");
  return data;
}

export function SongPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const song = parseSong(value);
  return song ? (
    <ChosenSong key={song.url} song={song} onChange={(s) => onChange(songValue(s))} onRemove={() => onChange("")} />
  ) : (
    <FindSong onPick={(s) => onChange(songValue(s))} />
  );
}

// ---------- Finding a song ----------

function FindSong({ onPick }: { onPick: (song: Song) => void }) {
  const [source, setSource] = useState<Source>("itunes");
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const player = usePlayer();
  const latest = useRef(0);

  const pick = (url: string, title = "", link = "") => {
    player.stop();
    onPick({ url, start: 0, end: 0, volume: 80, title, link });
  };

  async function attempt(id: string, run: () => Promise<void>) {
    setBusy(id);
    setError("");
    try {
      await run();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy("");
  }

  function search(text: string, from: Source = source) {
    const q = text.trim();
    if (!q) return;
    setQuery(q);
    player.stop();
    if (/^https?:/i.test(q)) {
      latest.current++;
      if (parseSong(q)) pick(q.split("#")[0]);
      else setError("Use a link to an audio file that starts with https://");
      return;
    }
    const turn = ++latest.current;
    void attempt("search", async () => {
      const params = new URLSearchParams({ q, source: from });
      const { results } = await getJson<{ results: Track[] }>(`/api/music/search?${params}`);
      // An older, slower answer must not replace a newer one
      if (turn === latest.current) setTracks(results);
    });
  }

  function upload(file: File | undefined) {
    if (!file) return;
    void attempt("upload", async () => {
      const body = new FormData();
      body.set("media", file);
      const { url } = await getJson<{ url: string }>("/api/uploads", { method: "POST", body });
      pick(url);
    });
  }

  /** Free tracks only get their file's address when they are needed. */
  const fileOf = async (track: Track) =>
    track.url || (await getJson<{ url: string }>(`/api/music/resolve?id=${encodeURIComponent(track.id)}`)).url;

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 p-3">
      <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed border-zinc-300 px-3 py-4 text-center text-sm font-medium text-zinc-800 focus-within:border-zinc-900 hover:border-zinc-900">
        {busy === "upload" ? <Spinner className="size-5" /> : <Upload size={18} aria-hidden />}
        {busy === "upload" ? "Uploading…" : "Upload a song"}
        <span className="text-xs font-normal text-zinc-500">MP3, M4A, WAV or OGG, up to 20 MB</span>
        <input
          type="file"
          accept={AUDIO_ACCEPT}
          className="sr-only"
          disabled={!!busy}
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>

      <p className="text-center text-xs text-zinc-500">or search for a song</p>
      <div className="flex gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // it may sit inside a form
            search(query);
          }}
          placeholder="Song, artist or a link"
          aria-label="Search songs"
          className={input}
        />
        <button
          type="button"
          onClick={() => search(query)}
          aria-label="Search"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white"
        >
          {busy === "search" ? <Spinner className="size-4" /> : <Search size={16} aria-hidden />}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1" role="group" aria-label="Kind of song">
        {SOURCES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={source === s.id}
            onClick={() => {
              setSource(s.id);
              setTracks(null);
              setError("");
              latest.current++;
              player.stop();
              if (query && !/^https?:/i.test(query)) search(query, s.id);
            }}
            className={cn(
              "h-8 rounded-md text-xs font-medium",
              source === s.id ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SONG_MOODS.map((m) => (
          <button key={m.label} type="button" onClick={() => search(m.search)} className={chip}>
            {m.label}
          </button>
        ))}
      </div>
      <p className="text-xs leading-5 text-zinc-500">
        {source === "itunes"
          ? "30-second previews from Apple Music. The page shows the song's name with a link to it."
          : "Full songs that are free to use. The page shows their credit."}
      </p>
      {tracks && !tracks.length && busy !== "search" && (
        <p className="text-sm text-zinc-600">No songs found. Try other words.</p>
      )}
      {!!tracks?.length && (
        <ul className="max-h-72 space-y-1 overflow-y-auto">
          {tracks.map((track) => (
            <li key={track.id} className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-zinc-50">
              <button
                type="button"
                aria-label={player.playing === track.id ? `Stop ${track.title}` : `Listen to ${track.title}`}
                onClick={() => {
                  if (player.playing === track.id) return player.stop();
                  void attempt(`listen-${track.id}`, async () => player.play(track.id, await fileOf(track)));
                }}
                className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-zinc-900 text-white"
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
                  {busy === `listen-${track.id}` ? (
                    <Spinner className="size-4" />
                  ) : player.playing === track.id ? (
                    <Pause size={16} aria-hidden />
                  ) : (
                    <Play size={16} aria-hidden />
                  )}
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900">{track.title}</p>
                <p className="truncate text-xs text-zinc-500">{track.artist}</p>
              </div>
              <button
                type="button"
                disabled={!!busy}
                onClick={() =>
                  attempt(`use-${track.id}`, async () =>
                    pick(await fileOf(track), [track.title, track.artist].filter(Boolean).join(" · "), track.link),
                  )
                }
                className={chip}
              >
                {busy === `use-${track.id}` ? "Adding…" : "Use"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------- The chosen song: part and volume ----------

/** How loud each slice of the song is (0 to 1), or null while loading or when it can't be read. */
function useWaveform(url: string) {
  const [bars, setBars] = useState<number[] | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    async function read() {
      // Most song files can be read directly. The rest go through our proxy, which only allows music hosts
      const { signal } = stop;
      const res = await fetch(url, { signal }).catch(() =>
        fetch(`/api/music/stream?url=${encodeURIComponent(url)}`, { signal }),
      );
      if (!res.ok || Number(res.headers.get("content-length")) > WAVE_MAX_BYTES) return stop.abort();
      const bytes = await res.arrayBuffer();
      if (bytes.byteLength > WAVE_MAX_BYTES) return;
      const sound = (await new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes)).getChannelData(0);
      const size = Math.max(1, Math.floor(sound.length / BARS));
      const peaks = Array.from({ length: BARS }, (_, i) => {
        let peak = 0;
        for (let k = i * size; k < (i + 1) * size; k += 16) peak = Math.max(peak, Math.abs(sound[k] ?? 0));
        return peak;
      });
      const loudest = Math.max(...peaks) || 1;
      if (!stop.signal.aborted) setBars(peaks.map((p) => p / loudest));
    }
    read().catch(() => {}); // no waveform; the sliders still work
    return () => stop.abort();
  }, [url]);
  return bars;
}

function ChosenSong({
  song,
  onChange,
  onRemove,
}: {
  song: Song;
  onChange: (song: Song) => void;
  onRemove: () => void;
}) {
  const [length, setLength] = useState(0);
  const [failed, setFailed] = useState(false);
  const bars = useWaveform(song.url);
  const player = usePlayer();
  const end = song.end || length;

  useEffect(() => {
    const probe = new Audio();
    probe.preload = "metadata";
    probe.onloadedmetadata = () => setLength(Number.isFinite(probe.duration) ? probe.duration : 0);
    probe.onerror = () => setFailed(true);
    probe.src = song.url;
    return () => {
      probe.onloadedmetadata = probe.onerror = null;
      probe.removeAttribute("src");
    };
  }, [song.url]);

  const update = (change: Partial<Song>) => {
    player.stop();
    onChange({ ...song, ...change });
  };
  // An end at the very end of the song is saved as 0: "play it all"
  const setEnd = (value: number) => update({ end: value >= length - 0.2 ? 0 : Math.max(value, song.start + MIN_PART) });
  const setStart = (value: number) => {
    const start = Math.min(value, end - MIN_PART);
    update({ start: Math.max(0, start), end: song.end });
  };

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 p-3">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label={player.playing ? "Stop" : "Listen to the chosen part"}
          onClick={() =>
            player.playing
              ? player.stop()
              : player.play("part", song.url, { start: song.start, end: song.end, volume: song.volume })
          }
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white"
        >
          {player.playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-medium text-zinc-900">
            <Music size={14} className="shrink-0" aria-hidden />
            <span className="truncate">{song.title || "Your song"}</span>
          </p>
          {length > 0 && (
            <p className="text-xs text-zinc-500 tabular-nums">
              Plays {clock(song.start)} to {clock(end)}, then repeats
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove song"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-red-600"
        >
          <Trash2 size={16} aria-hidden />
        </button>
      </div>

      {!length && !failed && <p className="text-xs text-zinc-500">Loading song…</p>}
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          This song can&apos;t be played. Remove it and choose another.
        </p>
      )}

      {length > MIN_PART && (
        <>
          {bars && (
            <div className="flex h-12 items-center gap-px" aria-hidden>
              {bars.map((bar, i) => {
                const at = (i / BARS) * length;
                return (
                  <span
                    key={i}
                    className={cn("flex-1 rounded-full", at >= song.start && at < end ? "bg-zinc-900" : "bg-zinc-200")}
                    style={{ height: `${Math.max(6, bar * 100)}%` }}
                  />
                );
              })}
            </div>
          )}
          <Slider label="Start" value={song.start} max={length} text={clock(song.start)} onChange={setStart} />
          <Slider label="End" value={end} max={length} text={clock(end)} onChange={setEnd} />
        </>
      )}
      <Slider
        label="Volume"
        value={song.volume}
        min={5}
        max={100}
        step={5}
        text={`${song.volume}%`}
        onChange={(volume) => update({ volume })}
      />
    </div>
  );
}

function Slider({
  label,
  text,
  onChange,
  min = 0,
  step = 0.1,
  ...range
}: {
  label: string;
  text: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex items-center gap-3 text-xs font-medium text-zinc-700">
      <span className="w-12 shrink-0">{label}</span>
      <input
        type="range"
        min={min}
        step={step}
        {...range}
        onChange={(e) => onChange(Number(e.target.value))}
        className="min-w-0 flex-1 accent-zinc-900"
      />
      <span className="w-10 shrink-0 text-right tabular-nums">{text}</span>
    </label>
  );
}
