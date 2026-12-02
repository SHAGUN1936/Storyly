"use client";

// Live preview of a page inside a phone, tablet or laptop, at the device's real screen size. Text shows up as it is typed; photos, videos and
// other bigger changes rebuild the page and return to the same scroll position.
//
//   <LivePreview … />         the preview with its device buttons
//   <PreviewDialog … />       the same, full screen

import { Laptop, RotateCcw, RotateCw, Smartphone, Tablet, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useVisitorTools, type SendReply } from "@/components/app/visitor-tools";
import { SiteFrame } from "@/components/site-frame";
import { useBlowDetector } from "@/lib/blow-detector";
import { withLivePreview, type PreviewState } from "@/lib/site-preview";
import { applySlotValues, type SiteStructure } from "@/lib/site-template";
import { useCloseOnBack } from "@/lib/use-close-on-back";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

/** `edge` is the frame around the screen: [top and bottom, left and right]. All sizes are in the device's own pixels. */
const DEVICES = [
  { id: "phone", label: "Phone", width: 390, height: 844, edge: [14, 14], corner: 58, icon: Smartphone },
  { id: "small", label: "Small phone", width: 360, height: 640, edge: [52, 14], corner: 40, icon: Smartphone },
  { id: "tablet", label: "Tablet", width: 820, height: 1180, edge: [30, 30], corner: 48, icon: Tablet },
  { id: "desktop", label: "Desktop", width: 1440, height: 900, edge: [26, 26], corner: 34, icon: Laptop },
] as const;

/** The laptop's keyboard half, seen from the front: how far it sticks out on each side, and its height. */
const LAPTOP_BASE = { overhang: 110, height: 34 };

type Values = Record<string, string>;
type Props = { structure: SiteStructure; values: Values; name?: string; title: string; className?: string };

/** Typing a date or link changes it letter by letter; wait for a pause before rebuilding the page. */
const REBUILD_DELAY = 600;

/** Previews show what would be sent, but send nothing. */
const pretendToSend: SendReply = async () => ({ ok: true, message: "Preview: email sirf live page se jaayega." });

/** Just the page, without a device around it. */
export function LiveFrame({ structure, values, name, title }: Omit<Props, "className">) {
  const frame = useRef<HTMLIFrameElement>(null);
  useBlowDetector(frame);
  const tools = useVisitorTools(frame, pretendToSend);
  const latest = useRef(values);
  const shown = useRef(values); // what the frame is showing now
  const view = useRef<PreviewState>({ y: 0, opened: false });
  const ready = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [html, setHtml] = useState(() =>
    withLivePreview(applySlotValues(structure, values, name), { y: 0, opened: false }),
  );

  const rebuild = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const next = withLivePreview(applySlotValues(structure, latest.current, name), view.current);
      shown.current = latest.current;
      setHtml((current) => {
        if (current !== next) ready.current = false;
        return next;
      });
    }, REBUILD_DELAY);
  }, [structure, name]);

  /** Sends text that changed since the frame was last updated. */
  const sendText = useCallback(() => {
    if (!ready.current) return;
    const changed: Values = {};
    let media = false;
    for (const slot of structure.slots) {
      if (latest.current[slot.id] === shown.current[slot.id]) continue;
      if (slot.type === "image") media = true;
      else changed[slot.id] = latest.current[slot.id];
    }
    shown.current = latest.current;
    if (Object.keys(changed).length) {
      frame.current?.contentWindow?.postMessage({ type: "storyly:text", values: changed }, "*");
    }
    if (media) rebuild();
  }, [structure, rebuild]);

  useEffect(() => {
    latest.current = values;
    sendText();
  }, [values, sendText]);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      const page = frame.current?.contentWindow;
      if (!page || e.source !== page) return;
      switch (e.data?.type) {
        case "storyly:ready":
          ready.current = true;
          sendText();
          break;
        case "storyly:rebuild":
          rebuild();
          break;
        case "storyly:opened":
          view.current.opened = true;
          break;
        case "storyly:scroll":
          if (typeof e.data.y === "number") view.current.y = e.data.y;
          break;
        case "storyly:wish":
          page.postMessage(
            { type: "storyly:wish-result", ok: true, message: "Preview: email sirf live page se jaayega." },
            "*",
          );
      }
    }
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer.current);
    };
  }, [rebuild, sendText]);

  return (
    <>
      <SiteFrame ref={frame} html={html} title={title} />
      {tools}
    </>
  );
}

export function LivePreview({ structure, values, name, title, className }: Props) {
  const [deviceId, setDeviceId] = useState<(typeof DEVICES)[number]["id"]>("phone");
  const [rotated, setRotated] = useState(false);
  const [replays, setReplays] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  const device = DEVICES.find((d) => d.id === deviceId)!;
  const isLaptop = device.id === "desktop";
  const sideways = rotated && !isLaptop;
  const [width, height] = sideways ? [device.height, device.width] : [device.width, device.height];
  const [edgeY, edgeX] = sideways ? [device.edge[1], device.edge[0]] : device.edge;
  const base = isLaptop ? LAPTOP_BASE : { overhang: 0, height: 0 };
  const bodyWidth = width + edgeX * 2;
  const bodyHeight = height + edgeY * 2;
  const fullWidth = bodyWidth + base.overhang * 2;
  const fullHeight = bodyHeight + base.height;

  // The page is laid out at the device's real size, then the whole device is shrunk to fit
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / fullWidth, el.clientHeight / fullHeight));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fullWidth, fullHeight]);

  const action =
    "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-200 disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className={cn("flex min-h-0 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-xl bg-zinc-200/70 p-1" role="group" aria-label="Preview device">
          {DEVICES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === deviceId}
              aria-label={label}
              title={label}
              onClick={() => setDeviceId(id)}
              className={cn(
                "inline-flex h-8 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium",
                id === deviceId ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900",
              )}
            >
              <Icon size={id === "small" ? 13 : 16} aria-hidden />
              <span className="hidden xl:inline">{label}</span>
            </button>
          ))}
        </div>
        <div className="flex">
          <button
            type="button"
            aria-pressed={sideways}
            disabled={isLaptop}
            onClick={() => setRotated((r) => !r)}
            className={action}
          >
            <RotateCw size={15} aria-hidden /> Rotate
          </button>
          <button type="button" onClick={() => setReplays((n) => n + 1)} className={action}>
            <RotateCcw size={15} aria-hidden /> Replay
          </button>
        </div>
      </div>

      <div ref={area} className="relative min-h-0 flex-1 overflow-hidden">
        <div
          className="absolute top-1/2 left-1/2"
          style={{
            width: fullWidth,
            height: fullHeight,
            transform: `translate(-50%, -50%) scale(${scale})`,
          }}
        >
          <div
            className="absolute top-0 bg-zinc-950 ring-2 ring-zinc-500 ring-inset"
            style={{
              left: base.overhang,
              width: bodyWidth,
              height: bodyHeight,
              borderRadius: isLaptop ? `${device.corner}px ${device.corner}px 0 0` : device.corner,
            }}
          >
            {/* Earpiece on the small phone, camera on the tablet and laptop */}
            {device.id !== "phone" && (
              <span
                aria-hidden
                className="absolute rounded-full bg-zinc-700"
                style={{
                  ...(device.id === "small"
                    ? sideways
                      ? { width: 6, height: 60 }
                      : { width: 60, height: 6 }
                    : { width: 10, height: 10 }),
                  ...(sideways ? { left: edgeX / 2, top: "50%" } : { left: "50%", top: edgeY / 2 }),
                  translate: "-50% -50%",
                }}
              />
            )}
            <div
              className="absolute overflow-hidden bg-white"
              style={{
                left: edgeX,
                top: edgeY,
                width,
                height,
                borderRadius: Math.max(6, device.corner - Math.max(edgeX, edgeY)),
              }}
            >
              <LiveFrame key={replays} structure={structure} values={values} name={name} title={title} />
            </div>
          </div>
          {isLaptop && (
            <div
              aria-hidden
              className="absolute bottom-0 left-0 flex w-full justify-center rounded-b-[34px] bg-linear-to-b from-zinc-300 to-zinc-500"
              style={{ height: base.height }}
            >
              <span className="h-3 w-60 rounded-b-xl bg-zinc-500" />
            </div>
          )}
        </div>
      </div>
      <p className="text-center text-xs text-zinc-500">
        {device.label}, {width} × {height}. Changes show as you type.
      </p>
    </div>
  );
}

export function PreviewDialog({
  onClose,
  action,
  ...props
}: Omit<Props, "className"> & {
  onClose: () => void;
  /** Shown beside the close button, e.g. "Use template". */
  action?: React.ReactNode;
}) {
  useScrollLock(true);
  useCloseOnBack(onClose);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={props.title}
      className="fixed inset-0 z-[90] flex flex-col gap-3 bg-zinc-100 p-3 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 flex-1 truncate font-semibold text-zinc-900">{props.title}</p>
        {action}
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-200"
        >
          <X size={20} aria-hidden />
        </button>
      </div>
      <LivePreview {...props} className="flex-1" />
    </div>,
    document.body,
  );
}
