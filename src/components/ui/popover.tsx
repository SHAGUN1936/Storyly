"use client";

// A floating panel beside a button (dropdown lists, the colour picker…). It picks the side with more room,
// follows the button when things scroll, and closes on Escape, a click elsewhere, or a click inside a frame.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const GAP = 6;
const EDGE = 8;

export function Popover({
  anchor,
  onClose,
  width,
  className,
  children,
}: {
  anchor: React.RefObject<HTMLElement | null>;
  /** Called with true when focus should go back to the button. */
  onClose: (refocus: boolean) => void;
  /** At least this wide, and never narrower than the button. */
  width: number;
  className?: string;
  children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  // Until it has been placed. Not "visibility: hidden": what is inside takes focus right away, and can't while hidden
  const [place, setPlace] = useState<React.CSSProperties>({ top: 0, left: 0, opacity: 0 });
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useLayoutEffect(() => {
    function move() {
      const box = anchor.current?.getBoundingClientRect();
      const content = panel.current;
      if (!box || !content) return;
      const below = window.innerHeight - box.bottom - GAP - EDGE;
      const above = box.top - GAP - EDGE;
      const wanted = content.scrollHeight + 2;
      const down = below >= wanted || below >= above;
      const w = Math.min(Math.max(width, box.width), window.innerWidth - EDGE * 2);
      setPlace({
        width: w,
        maxHeight: Math.max(120, down ? below : above),
        left: Math.max(EDGE, Math.min(box.left, window.innerWidth - w - EDGE)),
        ...(down ? { top: box.bottom + GAP } : { bottom: window.innerHeight - box.top + GAP }),
      });
    }
    move();
    const onScroll = (e: Event) => {
      if (!panel.current?.contains(e.target as Node)) move();
    };
    window.addEventListener("resize", move);
    window.addEventListener("scroll", onScroll, true);
    const observer = new ResizeObserver(move);
    for (const child of panel.current?.children ?? []) observer.observe(child);
    return () => {
      window.removeEventListener("resize", move);
      window.removeEventListener("scroll", onScroll, true);
      observer.disconnect();
    };
  }, [anchor, width]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      // The button's own click already toggles it
      if (!panel.current?.contains(target) && !anchor.current?.contains(target)) close.current(false);
    };
    // Clicks inside an iframe (the editor's canvas) never reach this page, but they take its focus away
    const onBlur = () => setTimeout(() => document.activeElement?.tagName === "IFRAME" && close.current(false));
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("blur", onBlur);
    };
  }, [anchor]);

  return createPortal(
    <div
      ref={panel}
      data-popover
      style={place}
      // React events pass through portals: without this, clicks would also reach a <label> or form around the button
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Escape") close.current(true);
        // Typing here must not trigger the page's or editor's shortcuts
        e.stopPropagation();
      }}
      className={cn(
        "fixed z-[120] animate-fade-in overflow-y-auto overscroll-contain rounded-xl border border-zinc-200 bg-white shadow-xl shadow-zinc-950/15",
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  );
}
