"use client";

// Handles around the selected element, drawn over the canvas: drag to resize, move or rotate it.
// The element itself can also be dragged (the canvas passes those drags on through `grab`).
// Moving and resizing line up with the parent, neighbours and the middle of the page, and show a guide line when
// they do. Alt turns that off; Shift keeps the shape (resize) or turns in steps of 15° (rotate).
//
// Drags update once per frame. While moving, only `translate` changes and the handles follow it directly:
// nothing on the page is measured again, and the change is saved when the drag ends.

import { Move, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { setStyle, visibleChildren } from "@/lib/editor/dom";
import { cn } from "@/lib/utils";
import { useEditor } from "./editor-context";

/** Where an element is inside the canvas's frame, in the page's own pixels. */
type Box = { left: number; top: number; width: number; height: number };
type Guides = { x?: number; y?: number };
type Handle = "e" | "s" | "se";
/** Starts moving the element from a press inside the page. */
export type Grab = (e: PointerEvent) => void;

/** How close (in screen pixels) something must be to line up. */
const SNAP = 5;
/** Moving faster than this (screen pixels per frame) never lines up, so quick drags stay smooth. */
const SNAP_SPEED = 6;
/** Only the nearest neighbours count: with many lines, the element would keep jumping between them. */
const SNAP_NEIGHBOURS = 6;
/** A press on the element only becomes a drag after this many pixels, so clicks still work. */
const DRAG_FROM = 4;
const MIN = 12;
const HANDLES: { id: Handle; label: string; className: string }[] = [
  { id: "e", label: "Resize width", className: "top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize h-6 w-2" },
  { id: "s", label: "Resize height", className: "-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize h-2 w-6" },
  { id: "se", label: "Resize", className: "-right-1.5 -bottom-1.5 cursor-nwse-resize size-3" },
];

const styleOf = (el: HTMLElement) => (el.ownerDocument.defaultView ?? window).getComputedStyle(el);

/** The element's `translate` in pixels (it may be written in %). */
export function readMove(el: HTMLElement) {
  const [x = "0", y = "0"] = styleOf(el).translate.replace("none", "").split(" ").filter(Boolean);
  const toPx = (value: string, size: number) => (parseFloat(value) || 0) * (value.endsWith("%") ? size / 100 : 1);
  return { x: toPx(x, el.offsetWidth), y: toPx(y, el.offsetHeight) };
}

export const moveValue = (x: number, y: number) => {
  const round = (n: number) => Math.round(n * 10) / 10;
  return round(x) || round(y) ? `${round(x)}px ${round(y)}px` : "";
};

/** Lines worth lining up with: edges and middles of the parent and nearest neighbours, and the page's middle. */
function snapLines(el: HTMLElement) {
  const xs: number[] = [];
  const ys: number[] = [];
  const add = (box: Box) => {
    xs.push(box.left, box.left + box.width / 2, box.left + box.width);
    ys.push(box.top, box.top + box.height / 2, box.top + box.height);
  };
  const parent = el.parentElement;
  if (parent) {
    const own = el.getBoundingClientRect();
    add(parent.getBoundingClientRect());
    visibleChildren(parent)
      .slice(0, 60)
      .filter((other) => other !== el)
      .map((other) => other.getBoundingClientRect())
      .filter((box) => box.width && box.height)
      .sort((a, b) => Math.abs(a.top - own.top) - Math.abs(b.top - own.top))
      .slice(0, SNAP_NEIGHBOURS)
      .forEach(add);
  }
  xs.push(el.ownerDocument.documentElement.clientWidth / 2);
  return { xs, ys };
}

/** The smallest shift that puts one of `edges` on one of `lines`. */
function nearest(edges: number[], lines: number[], reach: number) {
  let best: { shift: number; line: number } | null = null;
  for (const edge of edges) {
    for (const line of lines) {
      const shift = line - edge;
      if (Math.abs(shift) <= reach && (!best || Math.abs(shift) < Math.abs(best.shift))) best = { shift, line };
    }
  }
  return best;
}

/** Follows one press until it is released, at most once per frame. */
function track(target: HTMLElement, pointerId: number, onMove: (e: PointerEvent) => void, onEnd: () => void) {
  let latest: PointerEvent | null = null;
  let frame = 0;
  const run = () => {
    frame = 0;
    if (latest) onMove(latest);
    latest = null;
  };
  const move = (e: PointerEvent) => {
    latest = e;
    frame ||= requestAnimationFrame(run);
  };
  // Pointer capture can't be relied on inside the page's frame, so moves and letting go are followed on its window.
  // (Its window still gets them when the mouse leaves the frame with the button held.)
  const view = target.ownerDocument.defaultView ?? window;
  const released = (e: PointerEvent) => e.pointerId === pointerId && end();
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    target.removeEventListener("lostpointercapture", end);
    for (const w of new Set([view, window])) {
      w.removeEventListener("pointerup", released, true);
      if (w === view) w.removeEventListener("pointermove", move, true);
      w.removeEventListener("pointercancel", released, true);
    }
    cancelAnimationFrame(frame);
    run();
    onEnd();
  };
  // Keeps the drag going outside the element, also over the page's frame
  target.setPointerCapture(pointerId);
  target.addEventListener("lostpointercapture", end);
  for (const w of new Set([view, window])) {
    w.addEventListener("pointerup", released, true);
    if (w === view) w.addEventListener("pointermove", move, true);
    w.addEventListener("pointercancel", released, true);
  }
}

export function TransformBox({
  el,
  rect,
  scale,
  origin,
  canvasHeight,
  grab,
  onChange,
  onDragging,
}: {
  el: HTMLElement;
  /** Where to draw, on top of the canvas. */
  rect: Box;
  scale: number;
  /** Where the page's frame starts inside the canvas. */
  origin: { left: number; top: number };
  canvasHeight: number;
  /** Filled in here, so the canvas can start a move. */
  grab: React.RefObject<Grab | null>;
  /** Something changed size: everything drawn around the element must be drawn again. */
  onChange: () => void;
  onDragging: (dragging: boolean) => void;
}) {
  const { mobile, commit } = useEditor();
  const [guides, setGuides] = useState<Guides>({});
  const [readout, setReadout] = useState("");
  /** While moving, the handles are drawn from where the element started and shifted along with it. */
  const [start, setStart] = useState<Box | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const box = start ?? rect;

  const write = (prop: string, value: string) => setStyle(el, prop, value, mobile);

  function showGuides(next: Guides) {
    setGuides((now) => (now.x === next.x && now.y === next.y ? now : next));
  }
  function finish(key: string) {
    showGuides({});
    setReadout("");
    onDragging(false);
    commit(key);
  }

  /** `unit`: how many screen pixels one of the event's pixels is. Events inside the page come in the page's own. */
  function move(e: PointerEvent, target: HTMLElement, unit: number, from: number) {
    const first = { x: e.clientX, y: e.clientY };
    let last = first;
    let begun: { moved: { x: number; y: number }; own: DOMRect; lines: ReturnType<typeof snapLines> } | null = null;
    let end = { x: 0, y: 0 };
    const before = {
      value: el.style.getPropertyValue("translate"),
      priority: el.style.getPropertyPriority("translate"),
    };
    const page = el.ownerDocument.documentElement;

    track(
      target,
      e.pointerId,
      (now) => {
        const screenX = (now.clientX - first.x) * unit;
        const screenY = (now.clientY - first.y) * unit;
        if (!begun) {
          if (Math.hypot(screenX, screenY) < from) return;
          if (styleOf(el).display === "inline") write("display", "inline-block"); // inline elements cannot be moved
          begun = { moved: readMove(el), own: el.getBoundingClientRect(), lines: snapLines(el) };
          page.setAttribute("data-sl-moving", "");
          el.ownerDocument.getSelection()?.removeAllRanges();
          setStart(rect);
          onDragging(true);
        }
        const { moved, own, lines } = begun;
        let dx = screenX / scale;
        let dy = screenY / scale;
        const slow = Math.hypot(now.clientX - last.x, now.clientY - last.y) * unit < SNAP_SPEED;
        last = { x: now.clientX, y: now.clientY };
        const next: Guides = {};
        if (slow && !now.altKey) {
          const edges = (at: number, size: number) => [at, at + size / 2, at + size];
          const x = nearest(edges(own.left + dx, own.width), lines.xs, SNAP / scale);
          const y = nearest(edges(own.top + dy, own.height), lines.ys, SNAP / scale);
          if (x) {
            dx += x.shift;
            next.x = x.line;
          }
          if (y) {
            dy += y.shift;
            next.y = y.line;
          }
        }
        end = { x: moved.x + dx, y: moved.y + dy };
        // "important" also wins over the phone-only styles, which are changed only when the drag ends
        el.style.setProperty("translate", `${end.x}px ${end.y}px`, "important");
        if (frame.current) frame.current.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
        showGuides(next);
        setReadout(`${Math.round(end.x)}, ${Math.round(end.y)}`);
      },
      () => {
        if (!begun) return;
        page.removeAttribute("data-sl-moving");
        el.style.removeProperty("translate");
        if (before.value) el.style.setProperty("translate", before.value, before.priority);
        write("translate", moveValue(end.x, end.y));
        if (frame.current) frame.current.style.transform = "";
        setStart(null);
        finish("move");
      },
    );
  }

  useEffect(() => {
    grab.current = (e) => move(e, e.target as HTMLElement, scale, DRAG_FROM);
    return () => {
      grab.current = null;
    };
  });

  function press(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return false;
    e.preventDefault();
    return true;
  }

  function startResize(e: React.PointerEvent<HTMLButtonElement>, handle: Handle) {
    if (!press(e)) return;
    const from = { x: e.clientX, y: e.clientY };
    const size = { width: el.offsetWidth, height: el.offsetHeight };
    const own = el.getBoundingClientRect();
    const cs = styleOf(el);
    const lines = snapLines(el);
    const sum = (...props: string[]) => props.reduce((n, p) => n + (parseFloat(cs.getPropertyValue(p)) || 0), 0);
    // With content-box, width and height leave out padding and borders
    const content = cs.boxSizing === "content-box";
    const extraX = content ? sum("padding-left", "padding-right", "border-left-width", "border-right-width") : 0;
    const extraY = content ? sum("padding-top", "padding-bottom", "border-top-width", "border-bottom-width") : 0;
    const maxWidth = parseFloat(cs.maxWidth);
    const wide = handle !== "s";
    const tall = handle.includes("s");
    // A turned element's box on screen is not its own box, so its edges cannot be lined up
    const turned = !!(parseFloat(cs.rotate) || 0);
    if (cs.display === "inline") write("display", "inline-block"); // inline elements ignore width and height
    onDragging(true);
    track(
      e.currentTarget,
      e.pointerId,
      (now) => {
        let width = size.width + (now.clientX - from.x) / scale;
        let height = size.height + (now.clientY - from.y) / scale;
        const next: Guides = {};
        if (!now.altKey && !now.shiftKey && !turned) {
          const x = wide ? nearest([own.left + width], lines.xs, SNAP / scale) : null;
          const y = tall ? nearest([own.top + height], lines.ys, SNAP / scale) : null;
          if (x) {
            width += x.shift;
            next.x = x.line;
          }
          if (y) {
            height += y.shift;
            next.y = y.line;
          }
        }
        if (now.shiftKey && wide && tall && size.width) height = (width * size.height) / size.width;
        width = Math.max(MIN, Math.round(width));
        height = Math.max(MIN, Math.round(height));
        if (wide) {
          write("width", `${Math.max(0, width - extraX)}px`);
          if (maxWidth && width > maxWidth) write("max-width", `${width}px`);
        }
        if (tall) write("height", `${Math.max(0, height - extraY)}px`);
        showGuides(next);
        setReadout(`${el.offsetWidth} × ${el.offsetHeight}`);
        onChange();
      },
      () => finish("resize"),
    );
  }

  function startRotate(e: React.PointerEvent<HTMLButtonElement>) {
    if (!press(e)) return;
    const canvas = e.currentTarget.closest("[data-canvas]")!;
    const area = canvas.getBoundingClientRect();
    const middle = {
      x: area.left + rect.left + rect.width / 2 - canvas.scrollLeft,
      y: area.top + rect.top + rect.height / 2 - canvas.scrollTop,
    };
    const angleAt = (x: number, y: number) => (Math.atan2(y - middle.y, x - middle.x) * 180) / Math.PI;
    const first = angleAt(e.clientX, e.clientY);
    const turned = parseFloat(styleOf(el).rotate) || 0;
    onDragging(true);
    track(
      e.currentTarget,
      e.pointerId,
      (now) => {
        let angle = turned + angleAt(now.clientX, now.clientY) - first;
        angle = ((((angle + 180) % 360) + 360) % 360) - 180;
        if (now.shiftKey) angle = Math.round(angle / 15) * 15;
        else if (!now.altKey && Math.abs(angle - Math.round(angle / 90) * 90) < 3) angle = Math.round(angle / 90) * 90;
        angle = Math.round(angle * 10) / 10;
        write("rotate", angle ? `${angle}deg` : "");
        setReadout(`${angle}°`);
        onChange();
      },
      () => finish("rotate"),
    );
  }

  // Move and rotate go below the element. With no room there: beside a small one, or inside a long one
  const bottom = origin.top + canvasHeight;
  const below = box.top + box.height + 46 <= bottom;
  const long = box.height > canvasHeight / 2;
  const tools: React.CSSProperties =
    below || long
      ? { left: "50%", top: Math.min(box.height + 14, bottom - box.top - 42), translate: "-50% 0" }
      : {
          top: "50%",
          translate: "0 -50%",
          ...(box.left > 96 ? { right: "calc(100% + 12px)" } : { left: "calc(100% + 12px)" }),
        };
  // On something small, the side handles would cover it: only the corner one is kept
  const roomy: Record<Handle, boolean> = { e: box.height >= 30, s: box.width >= 44, se: true };

  const knob =
    "pointer-events-auto absolute touch-none rounded-full border border-[#09090b] bg-[#fff] shadow-sm hover:bg-[#d4d4d8]";
  const round =
    "pointer-events-auto flex size-7 touch-none items-center justify-center rounded-full border border-[#09090b] bg-[#fff] text-[#09090b] shadow hover:bg-[#d4d4d8]";

  return (
    <>
      <div
        ref={frame}
        data-transform-box
        className="pointer-events-none absolute z-[5] border-2 border-[#fff] outline-1 outline-[#09090b]"
        style={{ left: box.left - 2, top: box.top - 2, width: box.width + 4, height: box.height + 4 }}
      >
        {HANDLES.filter((h) => roomy[h.id]).map((h) => (
          <button
            key={h.id}
            type="button"
            tabIndex={-1}
            aria-label={h.label}
            title={`${h.label} (Shift keeps the shape, Alt turns off snapping)`}
            data-handle={h.id}
            onPointerDown={(e) => startResize(e, h.id)}
            className={cn(knob, h.className)}
          />
        ))}
        <div className="absolute flex gap-1.5" style={tools}>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Move"
            title="Drag to move (or drag the element, or use the arrow keys). Double-click to put it back"
            data-handle="move"
            onPointerDown={(e) => press(e) && move(e.nativeEvent, e.currentTarget, 1, 0)}
            onDoubleClick={() => {
              write("translate", "");
              commit("move");
            }}
            className={cn(round, "cursor-move")}
          >
            <Move size={14} aria-hidden />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Rotate"
            title="Drag to rotate (Shift for steps of 15°). Double-click to straighten"
            data-handle="rotate"
            onPointerDown={startRotate}
            onDoubleClick={() => {
              write("rotate", "");
              commit("rotate");
            }}
            className={cn(round, "cursor-grab active:cursor-grabbing")}
          >
            <RotateCw size={14} aria-hidden />
          </button>
          {readout && (
            <span className="flex h-7 items-center rounded-full bg-[#09090b] px-2.5 text-[11px] font-medium whitespace-nowrap text-[#fff] tabular-nums">
              {readout}
            </span>
          )}
        </div>
      </div>
      {guides.x !== undefined && (
        <span
          data-guide="x"
          className="pointer-events-none absolute z-[6] w-px bg-[#f43f5e]"
          style={{ left: origin.left + guides.x * scale, top: origin.top, height: canvasHeight }}
        />
      )}
      {guides.y !== undefined && (
        <span
          data-guide="y"
          className="pointer-events-none absolute right-0 left-0 z-[6] h-px bg-[#f43f5e]"
          style={{ top: origin.top + guides.y * scale }}
        />
      )}
    </>
  );
}
