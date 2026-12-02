"use client";

// The dark dialog that visitors see over a shared page (camera, and what is about to be sent).
// It belongs to this site, not to the page under it, whose code can neither read nor press anything here.

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useCloseOnBack } from "@/lib/use-close-on-back";

export function VisitorDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  // The phone's Back button closes this dialog (the camera, the reply), not the page under it
  useCloseOnBack(onClose);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-end justify-center bg-[#080207]/80 sm:items-center sm:p-4">
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={(e) => {
          e.stopPropagation(); // not for an editor preview behind
          if (e.key === "Escape") onClose();
          if (e.key !== "Tab" || !box.current) return;
          const stops = [
            ...box.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled)"),
          ];
          const [first, last] = [stops[0], stops[stops.length - 1]];
          const at = document.activeElement;
          if (e.shiftKey ? at === first || at === box.current : at === last) {
            e.preventDefault();
            (e.shiftKey ? last : first)?.focus();
          }
        }}
        className="flex max-h-[96dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#f7c873]/40 bg-[#1b0913] text-[#fff4ea] outline-hidden sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-2">
          <h2 id={titleId} className="font-serif text-xl font-semibold text-[#ffe7a8]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Band kijiye"
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>,
    // In full screen, only what is inside the full-screen element can be seen
    document.fullscreenElement instanceof HTMLDivElement ? document.fullscreenElement : document.body,
  );
}

export const visitorButton = {
  gold: "flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#f0c877] px-5 text-sm font-semibold text-[#35081a] hover:bg-[#ffe0a0] disabled:opacity-60",
  line: "flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#f7c873]/60 px-5 text-sm font-semibold text-[#fff4ea] hover:bg-white/10 disabled:opacity-60",
};
