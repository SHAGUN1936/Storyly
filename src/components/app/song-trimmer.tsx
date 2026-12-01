"use client";

// Chooses the part of a song to play, while listening to it: the song keeps going round the chosen part while its
// Start and End handles are dragged, or are set with "Start here" and "End here" at the moment playing.
// A tap on the waveform jumps there.

import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { clock } from "@/lib/song";
import { cn } from "@/lib/utils";

/** Shortest part that can be chosen, in seconds. */
const MIN_PART = 2;
/** Shown until the song has been read, or when it can't be. */
const FLAT = Array.from({ length: 90 }, () => 0.3);

type Edge = "start" | "end";

export function SongTrimmer({
  url,
  length,
  peaks,
  start: firstStart,
  end: firstEnd,
  volume,
  quiet = false,
  onChange,
}: {
  url: string;
  /** Of the whole song, in seconds. */
  length: number;
  /** How loud each slice of the song is, from 0 to 1. */
  peaks: number[] | null;
  start: number;
  end: number;
  volume: number;
  /** Stops playing, for example while the part is being saved. */
  quiet?: boolean;
  /** Called once a handle is let go, not all along the way. */
  onChange: (start: number, end: number) => void;
}) {
  const gap = Math.min(MIN_PART, length);
  const [range, setRangeState] = useState(() => ({
    start: Math.max(0, Math.min(firstStart, length - gap)),
    end: Math.min(firstEnd || length, length),
  }));
  /** The same part, for what runs while it plays. */
  const kept = useRef(range);
  const [now, setNow] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef<Edge | null>(null);
  const { start, end } = range;

  useEffect(() => {
    const a = new Audio(url);
    audio.current = a;
    a.onplay = () => setPlaying(true);
    a.onpause = () => setPlaying(false);
    return () => {
      a.onplay = a.onpause = null;
      a.pause();
      a.removeAttribute("src");
      audio.current = null;
    };
  }, [url]);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume / 100;
  }, [url, volume]);

  useEffect(() => {
    if (quiet) audio.current?.pause();
  }, [quiet]);

  // Round and round the chosen part
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const a = audio.current;
      if (a && !a.seeking) {
        if (a.currentTime >= kept.current.end - 0.03 || a.currentTime < kept.current.start - 0.25) {
          a.currentTime = kept.current.start;
        }
        setNow(a.currentTime);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const play = useCallback((from?: number) => {
    const a = audio.current;
    if (!a) return;
    if (from !== undefined) a.currentTime = from;
    setFailed(false);
    a.play().catch((err: Error) => err.name !== "AbortError" && setFailed(true));
  }, []);

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    play(a.currentTime < start || a.currentTime >= end - 0.05 ? start : undefined);
  }

  function jump(to: number) {
    const time = Math.min(Math.max(to, start), end - 0.1);
    setNow(time);
    play(time);
  }

  function move(edge: Edge, to: number) {
    const old = kept.current;
    const next =
      edge === "start"
        ? { ...old, start: Math.min(Math.max(0, to), old.end - gap) }
        : { ...old, end: Math.max(Math.min(length, to), old.start + gap) };
    kept.current = next;
    setRangeState(next);
    // Hear the new beginning, or the last seconds before the new end
    const a = audio.current;
    if (a && !a.paused) a.currentTime = edge === "start" ? next.start : Math.max(next.start, next.end - 3);
  }

  const save = () => onChange(kept.current.start, kept.current.end);

  function drop() {
    if (!dragging.current) return;
    dragging.current = null;
    save();
  }

  const timeAt = (x: number) => {
    const box = track.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - box.left) / box.width)) * length;
  };
  const at = (time: number) => `${(time / length) * 100}%`;
  const bars = peaks ?? FLAT;

  const here = (edge: Edge, label: string) => (
    <button
      type="button"
      disabled={now === null}
      onClick={() => {
        move(edge, now!);
        save();
      }}
      className="h-10 min-w-0 flex-1 cursor-pointer rounded-lg border border-zinc-200 px-2 text-xs font-semibold text-zinc-800 hover:border-zinc-900 disabled:cursor-default disabled:opacity-40 disabled:hover:border-zinc-200"
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-2.5" data-trimmer>
      {/* The handles at the ends need a little room to each side */}
      <div className="px-2.5">
        <div
          ref={track}
          data-wave={peaks ? "ready" : "flat"}
          className="relative h-20 cursor-pointer touch-none rounded-lg bg-zinc-50 select-none"
          onPointerDown={(e) => jump(timeAt(e.clientX))}
        >
          <div className="absolute inset-y-2 flex w-full items-center gap-px" aria-hidden>
            {bars.map((bar, i) => {
              const time = ((i + 0.5) / bars.length) * length;
              const inside = time >= start && time <= end;
              return (
                <span
                  key={i}
                  className={cn(
                    "min-w-0 flex-1 rounded-full",
                    !inside ? "bg-zinc-200" : now !== null && time <= now ? "bg-zinc-950" : "bg-zinc-400",
                  )}
                  style={{ height: `${Math.max(6, bar * 100)}%` }}
                />
              );
            })}
          </div>
          {now !== null && (
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-zinc-950"
              style={{ left: at(now) }}
            />
          )}
          {(["start", "end"] as const).map((edge) => (
            <div
              key={edge}
              role="slider"
              tabIndex={0}
              aria-label={edge === "start" ? "Start" : "End"}
              aria-valuemin={0}
              aria-valuemax={Math.round(length)}
              aria-valuenow={Math.round(range[edge])}
              aria-valuetext={clock(range[edge])}
              onKeyDown={(e) => {
                const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
                if (!step) return;
                e.preventDefault();
                move(edge, range[edge] + step);
                save();
              }}
              onPointerDown={(e) => {
                e.stopPropagation(); // not a tap on the waveform
                dragging.current = edge;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => dragging.current === edge && move(edge, timeAt(e.clientX))}
              onPointerUp={drop}
              onPointerCancel={drop}
              className="group absolute inset-y-0 z-10 flex w-9 -translate-x-1/2 cursor-ew-resize touch-none items-center justify-center outline-hidden"
              style={{ left: at(range[edge]) }}
            >
              <span className="absolute h-full w-1 rounded-full bg-zinc-950" />
              <span className="relative flex h-9 w-4 items-center justify-center rounded-md bg-zinc-950 shadow ring-2 ring-white group-focus-visible:ring-zinc-500">
                <span className="h-3.5 w-0.5 rounded-full bg-white/80" />
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-zinc-600 tabular-nums">
        <span>
          Start <b className="font-semibold text-zinc-950">{clock(start)}</b>
        </span>
        <span>{now === null ? `${clock(end - start)} long` : clock(now)}</span>
        <span>
          End <b className="font-semibold text-zinc-950">{clock(end)}</b>
        </span>
      </div>

      <div className="flex items-center gap-2">
        {here("start", "Start here")}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-zinc-900 text-white hover:bg-zinc-800"
        >
          {playing ? <Pause size={18} aria-hidden /> : <Play size={18} className="ml-0.5" aria-hidden />}
        </button>
        {here("end", "End here")}
      </div>
      {failed && (
        <p role="alert" className="text-xs text-red-700">
          This song couldn&apos;t be played here.
        </p>
      )}
    </div>
  );
}
