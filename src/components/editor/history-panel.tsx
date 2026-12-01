"use client";

// Every step since the editor was opened, newest first. Click one to go back (or forward) to it.

import { cn } from "@/lib/utils";

export type HistoryStep = { html: string; label: string; at: number };

const LABELS: Record<string, string> = {
  resize: "Resized",
  move: "Moved",
  rotate: "Rotated",
  nudge: "Moved",
  recover: "Brought back unsaved work",
  timeline: "Changed the timeline",
  song: "Changed the song",
  css: "Changed custom CSS",
  "--sl-dur": "Changed an animation",
  "--sl-delay": "Changed an animation",
  "--sl-ease": "Changed an animation",
  "--sl-repeat": "Changed an animation",
};

/** What a step did, from the key it was recorded with ("style:font-size" -> "Changed font size"). */
export function stepLabel(key = "") {
  if (LABELS[key]) return LABELS[key];
  if (key.startsWith("style:")) return `Changed ${key.slice(6).replace(/-/g, " ")}`;
  if (key.startsWith("theme:")) return "Changed a theme colour";
  if (key.startsWith("setting-")) return "Changed a setting";
  return "Edited the page";
}

export function HistoryPanel({
  steps,
  current,
  onGo,
}: {
  steps: HistoryStep[];
  current: number;
  onGo: (index: number) => void;
}) {
  return (
    <ol className="p-2">
      {steps
        .map((step, i) => (
          <li key={i}>
            <button
              type="button"
              aria-current={i === current ? "step" : undefined}
              onClick={() => onGo(i)}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs",
                i === current ? "bg-zinc-900 font-medium text-white" : "text-zinc-700 hover:bg-zinc-100",
                // Steps that were undone
                i > current && "text-zinc-400",
              )}
            >
              <span className="min-w-0 flex-1 truncate">{step.label}</span>
              <time className="shrink-0 text-[11px] tabular-nums opacity-70">
                {new Date(step.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </time>
            </button>
          </li>
        ))
        .reverse()}
    </ol>
  );
}
