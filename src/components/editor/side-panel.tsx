"use client";

// A floating panel at the side of the editor. Drag its inner edge (or focus it and use the arrow keys)
// to change its width; double-click to put it back. The width is remembered in this browser.

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const MIN = 248;
const MAX = 520;
const clamp = (width: number) => Math.round(Math.min(MAX, Math.max(MIN, width)));

export function SidePanel({
  id,
  side,
  label,
  initial,
  raised,
  children,
}: {
  /** Remembers the width under this name. */
  id: string;
  side: "left" | "right";
  label: string;
  initial: number;
  /** Above the cover that freezes the rest of the editor. */
  raised?: boolean;
  children: React.ReactNode;
}) {
  const key = `storyly-panel:${id}`;
  const [width, setWidth] = useState(initial);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(key));
      if (saved) setWidth(clamp(saved));
    } catch {
      // Storage is blocked: the panel keeps its usual width
    }
  }, [key]);

  function resize(next: number) {
    setWidth(clamp(next));
    try {
      localStorage.setItem(key, String(clamp(next)));
    } catch {
      // As above
    }
  }

  /** +1 when dragging right makes the panel wider. */
  const direction = side === "left" ? 1 : -1;

  return (
    <aside aria-label={label} className={cn("relative shrink-0", raised && "z-50")} style={{ width }}>
      <div
        key={label}
        className="h-full scroll-pt-14 overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white"
      >
        {children}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label={`Resize ${label}`}
        aria-valuenow={width}
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          const handle = e.currentTarget;
          const from = e.clientX;
          handle.setPointerCapture(e.pointerId);
          handle.onpointermove = (now) => resize(width + (now.clientX - from) * direction);
          handle.onlostpointercapture = () => {
            handle.onpointermove = null;
            handle.onlostpointercapture = null;
          };
        }}
        onDoubleClick={() => resize(initial)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          e.stopPropagation();
          resize(width + (e.key === "ArrowRight" ? 16 : -16) * direction);
        }}
        className={cn(
          "group absolute inset-y-4 z-20 flex w-2 cursor-col-resize touch-none justify-center outline-hidden",
          side === "left" ? "-right-2" : "-left-2",
        )}
      >
        <span className="w-0.5 rounded-full bg-zinc-900 opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-100" />
      </div>
    </aside>
  );
}
