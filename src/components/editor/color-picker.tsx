"use client";

// The editor's colour picker: a shade area, hue and opacity, picking from the screen, and the page's own colours.

import { Pipette } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatColor, pageColors, parseColor, toHsva, toRgba, type Hsva } from "@/lib/editor/color";
import { Popover } from "@/components/ui/popover";
import { useEditor } from "./editor-context";

/** Shows see-through colours. */
export const CHECKS = "repeating-conic-gradient(#a1a1aa 0 25%, #fff 0 50%) 0 0 / 8px 8px";

type EyeDropperWindow = Window & { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function ColorPicker({
  anchor,
  value,
  onChange,
  onClose,
}: {
  anchor: React.RefObject<HTMLElement | null>;
  value: string;
  onChange: (value: string) => void;
  onClose: (refocus: boolean) => void;
}) {
  const { doc } = useEditor();
  // Kept here as HSV: black and white have no hue, so converting back and forth would lose it
  const [color, setColor] = useState<Hsva>(() => toHsva(parseColor(value) ?? { r: 247, g: 200, b: 115, a: 1 }));
  const [swatches] = useState(() => (doc ? pageColors(doc) : []));
  const area = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  });

  /** Dragging changes the colour many times a second; the page only needs it once per drawn frame. */
  function apply(next: Hsva) {
    setColor(next);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => latest.current(formatColor(toRgba(next))));
  }

  function pickShade(e: React.PointerEvent) {
    const box = area.current!.getBoundingClientRect();
    apply({
      ...color,
      s: clamp01((e.clientX - box.left) / box.width),
      v: 1 - clamp01((e.clientY - box.top) / box.height),
    });
  }

  async function pickFromScreen() {
    const Dropper = (window as EyeDropperWindow).EyeDropper;
    if (!Dropper) return;
    try {
      const { sRGBHex } = await new Dropper().open();
      const picked = parseColor(sRGBHex);
      if (picked) apply(toHsva(picked));
    } catch {
      // Cancelled with Escape
    }
  }

  const solid = formatColor(toRgba({ ...color, a: 1 }));
  const pure = formatColor(toRgba({ h: color.h, s: 1, v: 1, a: 1 }));
  const slider =
    "h-3 w-full cursor-pointer appearance-none rounded-full outline-offset-2 [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#fff] [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_#000]";

  return (
    <Popover anchor={anchor} width={248} onClose={onClose} className="space-y-3 p-3">
      <div
        ref={area}
        role="slider"
        tabIndex={0}
        aria-label="Shade. Arrow keys change strength and brightness"
        aria-valuenow={Math.round(color.v * 100)}
        aria-valuetext={`Strength ${Math.round(color.s * 100)}%, brightness ${Math.round(color.v * 100)}%`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pickShade(e);
        }}
        onPointerMove={(e) => e.buttons === 1 && pickShade(e)}
        onKeyDown={(e) => {
          const by = e.shiftKey ? 0.1 : 0.01;
          const moves: Record<string, Partial<Hsva>> = {
            ArrowLeft: { s: clamp01(color.s - by) },
            ArrowRight: { s: clamp01(color.s + by) },
            ArrowUp: { v: clamp01(color.v + by) },
            ArrowDown: { v: clamp01(color.v - by) },
          };
          if (!moves[e.key]) return;
          e.preventDefault();
          apply({ ...color, ...moves[e.key] });
        }}
        className="relative h-36 cursor-crosshair touch-none rounded-lg outline-offset-2"
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), ${pure}`,
        }}
      >
        <span
          className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-[#fff] shadow-[0_0_0_1px_#000]"
          style={{ left: `${color.s * 100}%`, top: `${(1 - color.v) * 100}%`, background: solid }}
        />
      </div>

      <input
        type="range"
        aria-label="Hue"
        min={0}
        max={359}
        value={Math.round(color.h)}
        onChange={(e) => apply({ ...color, h: Number(e.target.value) })}
        className={slider}
        style={{ background: "linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)" }}
      />
      <input
        type="range"
        aria-label="Opacity"
        min={0}
        max={100}
        value={Math.round(color.a * 100)}
        onChange={(e) => apply({ ...color, a: Number(e.target.value) / 100 })}
        className={slider}
        style={{ background: `linear-gradient(to right, transparent, ${solid}), ${CHECKS}` }}
      />

      <div className="flex items-center gap-2 text-xs text-zinc-600">
        <span className="flex-1 truncate font-mono text-zinc-900">{formatColor(toRgba(color))}</span>
        {typeof window !== "undefined" && "EyeDropper" in window && (
          <button
            type="button"
            onClick={pickFromScreen}
            className="flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 px-2 font-medium hover:border-zinc-900 hover:text-zinc-900"
          >
            <Pipette size={13} aria-hidden /> Pick
          </button>
        )}
      </div>

      {swatches.length > 0 && (
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-zinc-500">On this page</p>
          <div className="grid grid-cols-8 gap-1.5">
            {swatches.map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                aria-label={`Use ${hex}`}
                onClick={() => apply({ ...toHsva(parseColor(hex)!), a: 1 })}
                className="aspect-square rounded-md ring-1 ring-zinc-300 transition-transform ring-inset hover:scale-110"
                style={{ background: hex }}
              />
            ))}
          </div>
        </div>
      )}
    </Popover>
  );
}
