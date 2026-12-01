"use client";

// Timeline along the bottom: every animation that starts when the page opens, as a bar.
// Drag a bar to change when it starts and its right end to change how long it takes (or use the arrow keys;
// with Shift they change the length). "Play all" plays them together.

import { Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ANIM, play, readSeconds, triggerOf, writeSeconds } from "@/lib/editor/animate";
import { elementName, isElement } from "@/lib/editor/dom";
import { ANIMATIONS, isLoop } from "@/lib/editor/runtime";
import { cn } from "@/lib/utils";
import { IconButton } from "./controls";
import { useEditor } from "./editor-context";

const STEP = 0.05;
const snap = (seconds: number) => Math.round(seconds / STEP) * STEP;

type Bar = { el: HTMLElement; delay: number; length: number };

export function Timeline({ onClose }: { onClose: () => void }) {
  const { doc, viewRoot, selected, select, commit } = useEditor();
  const [playhead, setPlayhead] = useState<number | null>(null);
  const [, redraw] = useState(0);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const bars: Bar[] = Array.from((viewRoot ?? doc?.body)?.querySelectorAll(`[${ANIM}]`) ?? [])
    .filter(isElement)
    .filter((el) => triggerOf(el) === "load" && !el.closest("[data-storyly-hidden]"))
    .map((el) => ({
      el,
      delay: readSeconds(el, "--sl-delay", 0),
      length: readSeconds(el, "--sl-dur", isLoop(el.getAttribute(ANIM)!) ? 1.6 : 0.8),
    }));
  const end = Math.max(0, ...bars.map((b) => b.delay + b.length));
  const total = Math.max(4, Math.ceil(end + 0.5));

  function playAll() {
    play(bars.map((b) => b.el));
    cancelAnimationFrame(frame.current);
    const started = performance.now();
    const tick = (now: number) => {
      const passed = Math.max(0, (now - started) / 1000);
      setPlayhead(passed < end ? passed : null);
      if (passed < end) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  function drag(e: React.PointerEvent<HTMLElement>, bar: Bar, part: "delay" | "length") {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget;
    const track = target.closest("[data-track]")!.getBoundingClientRect();
    const from = e.clientX;
    // Captured here: the timeline may get longer while dragging
    const perPixel = total / track.width;
    let moved = false;
    target.setPointerCapture(e.pointerId);
    target.onpointermove = (now) => {
      const by = (now.clientX - from) * perPixel;
      if (Math.abs(now.clientX - from) > 2) moved = true;
      if (!moved) return;
      if (part === "delay") writeSeconds(bar.el, "--sl-delay", snap(bar.delay + by));
      else writeSeconds(bar.el, "--sl-dur", Math.max(0.1, snap(bar.length + by)));
      redraw((n) => n + 1);
    };
    target.onlostpointercapture = () => {
      target.onpointermove = null;
      target.onlostpointercapture = null;
      if (moved) commit("timeline");
      else select(bar.el, { scroll: true });
    };
  }

  function onKey(e: React.KeyboardEvent, bar: Bar) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    e.stopPropagation();
    const by = e.key === "ArrowRight" ? 0.1 : -0.1;
    if (e.shiftKey) writeSeconds(bar.el, "--sl-dur", Math.max(0.1, bar.length + by));
    else writeSeconds(bar.el, "--sl-delay", bar.delay + by);
    commit("timeline");
  }

  return (
    <section aria-label="Timeline" className="flex h-56 shrink-0 flex-col border-t border-zinc-200 bg-white">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-zinc-100 px-3">
        <h2 className="text-xs font-semibold">Timeline</h2>
        <span className="text-xs text-zinc-500">Animations that start when the page opens</span>
        <button
          type="button"
          onClick={playAll}
          disabled={!bars.length}
          className="ml-auto flex h-7 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
        >
          <Play size={12} aria-hidden /> Play all
        </button>
        <IconButton label="Close timeline" onClick={onClose} className="size-7">
          <X size={14} />
        </IconButton>
      </div>

      {bars.length ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="sticky top-0 z-10 grid grid-cols-[190px_1fr] bg-white">
            <span />
            <div className="relative mr-4 h-6 border-b border-zinc-100">
              {Array.from({ length: total + 1 }, (_, s) => (
                <span
                  key={s}
                  className="absolute top-1 -translate-x-1/2 text-[10px] text-zinc-500 tabular-nums"
                  style={{ left: `${(s / total) * 100}%` }}
                >
                  {s}s
                </span>
              ))}
              {playhead !== null && (
                <span
                  className="pointer-events-none absolute top-5 z-10 h-48 w-px bg-[#f43f5e]"
                  style={{ left: `${(playhead / total) * 100}%` }}
                />
              )}
            </div>
          </div>
          {bars.map((bar, i) => {
            const name = elementName(bar.el);
            const effect = ANIMATIONS.find((a) => a.id === bar.el.getAttribute(ANIM))?.label ?? "";
            const when = `${bar.delay.toFixed(2)}s to ${(bar.delay + bar.length).toFixed(2)}s`;
            return (
              <div key={i} className="grid grid-cols-[190px_1fr] items-center hover:bg-zinc-50">
                <button
                  type="button"
                  onClick={() => select(bar.el, { scroll: true })}
                  className={cn(
                    "truncate px-3 py-2 text-left text-xs text-zinc-600 hover:text-zinc-900",
                    selected === bar.el && "font-semibold text-zinc-900",
                  )}
                >
                  {name}
                </button>
                <div data-track className="relative mr-4 h-8">
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label={`${name}, ${effect}`}
                    aria-valuenow={bar.delay}
                    aria-valuemin={0}
                    aria-valuetext={when}
                    title={when}
                    onPointerDown={(e) => drag(e, bar, "delay")}
                    onKeyDown={(e) => onKey(e, bar)}
                    className={cn(
                      "absolute top-1 flex h-6 min-w-4 cursor-grab touch-none items-center overflow-hidden rounded-md pr-3 pl-2 text-[11px] font-medium active:cursor-grabbing",
                      selected === bar.el ? "bg-zinc-900 text-white" : "bg-zinc-300 text-zinc-900",
                    )}
                    style={{ left: `${(bar.delay / total) * 100}%`, width: `${(bar.length / total) * 100}%` }}
                  >
                    <span className="truncate">{effect}</span>
                    <span
                      data-bar-end
                      onPointerDown={(e) => drag(e, bar, "length")}
                      className="absolute inset-y-0 right-0 w-2 cursor-ew-resize touch-none bg-zinc-950/30"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="m-auto max-w-sm px-4 text-center text-xs leading-5 text-zinc-500">
          Nothing here yet. Select something on the page and choose how it arrives under Animation in the right panel.
        </p>
      )}
    </section>
  );
}
