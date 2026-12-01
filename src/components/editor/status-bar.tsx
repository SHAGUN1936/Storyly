"use client";

// Along the bottom: where the selection sits in the page (click to select a parent), and how the canvas is shown.

import { ChevronRight, Film, Maximize2, Minus, Plus, SquareDashed } from "lucide-react";
import { Dropdown } from "@/components/ui/dropdown";
import { elementName, kindName } from "@/lib/editor/dom";
import { cn } from "@/lib/utils";
import { IconButton } from "./controls";
import { useEditor } from "./editor-context";

const ZOOMS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

export function StatusBar({
  zoom,
  onZoom,
  onZoomStep,
  outlines,
  onOutlines,
  timeline,
  onTimeline,
  focus,
  onFocus,
}: {
  zoom: number | "fit";
  onZoom: (zoom: number | "fit") => void;
  onZoomStep: (step: -1 | 1) => void;
  outlines: boolean;
  onOutlines: () => void;
  timeline: boolean;
  onTimeline: () => void;
  focus: boolean;
  onFocus: () => void;
}) {
  const { doc, selected, select } = useEditor();

  const path: HTMLElement[] = [];
  for (let el = selected; el && el !== doc?.body && el.tagName !== "HTML"; el = el.parentElement) path.unshift(el);

  const zooms = [...new Set([...ZOOMS, ...(zoom === "fit" ? [] : [zoom])])].sort((a, b) => a - b);

  return (
    <footer className="flex h-10 shrink-0 items-center gap-1 px-3 text-xs text-zinc-500">
      <nav aria-label="Selected element" className="flex min-w-0 flex-1 items-center overflow-hidden">
        <button
          type="button"
          onClick={() => select(null)}
          className={cn("shrink-0 rounded px-1.5 py-1 hover:text-zinc-900", !path.length && "text-zinc-900")}
        >
          Page
        </button>
        {path.length > 4 && <span className="px-1">…</span>}
        {path.slice(-4).map((el, i, shown) => (
          <span key={i} className="flex min-w-0 items-center">
            <ChevronRight size={12} className="shrink-0 text-zinc-400" aria-hidden />
            <button
              type="button"
              title={elementName(el)}
              onClick={() => select(el)}
              className={cn(
                "truncate rounded px-1.5 py-1 hover:text-zinc-900",
                i === shown.length - 1 && "font-medium text-zinc-900",
              )}
            >
              {i === shown.length - 1 ? elementName(el) : kindName(el)}
            </button>
          </span>
        ))}
      </nav>

      <IconButton label="Show every element's outline" active={outlines} onClick={onOutlines}>
        <SquareDashed size={15} />
      </IconButton>
      <IconButton label="Animation timeline (T)" active={timeline} onClick={onTimeline}>
        <Film size={15} />
      </IconButton>
      <IconButton label="Focus: hide the panels (Ctrl+\)" active={focus} onClick={onFocus}>
        <Maximize2 size={15} />
      </IconButton>
      <span className="mx-1.5 h-5 w-px bg-zinc-200" />
      <IconButton label="Zoom out (Ctrl+-)" onClick={() => onZoomStep(-1)}>
        <Minus size={14} />
      </IconButton>
      <Dropdown
        quiet
        size="sm"
        label="Zoom"
        value={String(zoom)}
        onChange={(value) => onZoom(value === "fit" ? "fit" : Number(value))}
        options={[
          { value: "fit", label: "Fit", hint: "Ctrl 0" },
          ...zooms.map((z) => ({ value: String(z), label: `${Math.round(z * 100)}%` })),
        ]}
        className="w-20"
      />
      <IconButton label="Zoom in (Ctrl++)" onClick={() => onZoomStep(1)}>
        <Plus size={14} />
      </IconButton>
    </footer>
  );
}
