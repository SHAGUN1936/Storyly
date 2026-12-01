"use client";

// The page as visitors get it, covering the whole screen, with nothing of the editor around it.
// On Desktop it fills the window. Tablet and Phone show it at their real size.

import { RotateCcw, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LiveFrame } from "@/components/app/live-preview";
import type { SiteStructure } from "@/lib/site-template";
import { cn } from "@/lib/utils";
import { DEVICES, type Device } from "./editor-context";

const HEIGHTS: Record<Device, number> = { desktop: 0, tablet: 1180, mobile: 844 };
const NO_VALUES = {};

export function FullPreview({
  html,
  device: startDevice,
  icons,
  onClose,
}: {
  html: string;
  device: Device;
  icons: Record<Device, LucideIcon>;
  onClose: () => void;
}) {
  const [device, setDevice] = useState(startDevice);
  const [replays, setReplays] = useState(0);
  const [scale, setScale] = useState(1);
  const view = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  const structure = useMemo<SiteStructure>(() => ({ type: "site", document: html, slots: [] }), [html]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = view.current;
    closeButton.current?.focus();
    // The browser's own full screen too. Where that isn't allowed, this still covers the whole window
    el?.requestFullscreen?.().catch(() => {});
    let wasFull = false;
    const onFull = () => {
      // Escape leaves full screen without sending the key, so leaving it also closes the preview
      if (wasFull && !document.fullscreenElement) close.current();
      wasFull = document.fullscreenElement !== null;
    };
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      document.removeEventListener("fullscreenchange", onFull);
      if (el && document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
      before?.focus?.();
    };
  }, []);

  const [width, height] = [DEVICES[device].width, HEIGHTS[device]];
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerWidth - 32) / width, (window.innerHeight - 32) / height));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [width, height]);

  const framed = device !== "desktop";
  const button =
    "flex size-9 items-center justify-center rounded-full text-[#d4d4d8] hover:bg-[#3f3f46] hover:text-[#fff]";

  return createPortal(
    <div
      ref={view}
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen preview"
      className="fixed inset-0 z-[105] flex items-center justify-center bg-[#000]"
      onKeyDown={(e) => {
        e.stopPropagation(); // not for the editor behind
        if (e.key === "Escape") onClose();
      }}
    >
      <div
        className={cn("shrink-0 overflow-hidden", framed && "rounded-[32px] ring-1 ring-[#52525b]")}
        style={framed ? { width, height, transform: `scale(${scale})` } : { width: "100%", height: "100%" }}
      >
        <LiveFrame
          key={`${device}-${replays}`}
          structure={structure}
          values={NO_VALUES}
          title={`${DEVICES[device].label} preview`}
        />
      </div>

      {/* Quiet until it is used, so it doesn't get in the way of the page */}
      <div className="fixed top-3 right-3 flex items-center gap-0.5 rounded-full bg-[#18181b] p-1 opacity-60 shadow-xl transition-opacity focus-within:opacity-100 hover:opacity-100">
        {(Object.keys(DEVICES) as Device[]).map((d) => {
          const Icon = icons[d];
          return (
            <button
              key={d}
              type="button"
              title={DEVICES[d].label}
              aria-label={`Preview on ${DEVICES[d].label}`}
              aria-pressed={device === d}
              onClick={() => setDevice(d)}
              className={cn(button, device === d && "bg-[#3f3f46] text-[#fff]")}
            >
              <Icon size={16} aria-hidden />
            </button>
          );
        })}
        <button
          type="button"
          title="Replay"
          aria-label="Replay"
          onClick={() => setReplays((n) => n + 1)}
          className={button}
        >
          <RotateCcw size={16} aria-hidden />
        </button>
        <button
          ref={closeButton}
          type="button"
          title="Back to editing (Esc)"
          aria-label="Back to editing"
          onClick={onClose}
          className={button}
        >
          <X size={18} aria-hidden />
        </button>
      </div>
    </div>,
    document.body,
  );
}
