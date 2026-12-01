"use client";

// The page being edited, shown at the chosen device width and zoom.
//
// The iframe has sandbox="allow-same-origin" without "allow-scripts": the template's own scripts never
// run here, and the editor can read and change the page directly. Clicks pick elements, double-click
// types into text, and blocks from the Insert panel can be dropped onto the page.

import { ArrowDown, ArrowUp, Copy, CornerLeftUp, EyeOff, Music, Trash2 } from "lucide-react";
import { ContextMenu } from "./context-menu";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  clearEditorAttrs,
  editableHtml,
  isElement,
  isPickable,
  isTag,
  isTextElement,
  kindName,
} from "@/lib/editor/dom";
import { cn } from "@/lib/utils";
import { isPart } from "@/lib/editor/pages";
import { DEVICES, useEditor, type DropPosition } from "./editor-context";
import { TransformBox, type Grab } from "./transform-box";

export const BLOCK_MIME = "application/x-storyly-block";

const GUTTER = 32;
/** The right-click menu's size, with some room around it, to keep it inside the canvas. */
const MENU = { width: 236, height: 372 };

type Handlers = {
  onReady: (doc: Document) => void;
  onKey: (e: KeyboardEvent) => void;
  onTextEdited: () => void;
  /** Ctrl + mouse wheel: the size the canvas should be shown at. */
  onZoom: (zoom: number) => void;
  /** How large the canvas is shown now (also when it is set to fit). */
  onScale: (scale: number) => void;
  onDropBlock: (blockId: string, target: HTMLElement, position: DropPosition) => void;
};

/** The nearest element that can be picked (not a <br>, <script>…). */
function pickable(node: EventTarget | null, doc: Document) {
  let el = isElement(node) ? node : null;
  while (el && !isPickable(el)) el = el.parentElement;
  return el && el !== doc.documentElement ? el : doc.body;
}

const canHoldChildren = (el: Element) =>
  !isTextElement(el) && !isTag(el, "IMG", "HR", "INPUT", "TEXTAREA", "SELECT", "VIDEO", "IFRAME", "SVG");

/** Where a drop lands: the top/bottom edge of `el` = before/after, the middle of a container = inside. */
export function dropPosition(el: Element, clientY: number, box: Element = el): DropPosition {
  const rect = box.getBoundingClientRect();
  const y = (clientY - rect.top) / Math.max(rect.height, 1);
  if (el.tagName === "BODY") return "inside";
  if (canHoldChildren(el) && y > 0.25 && y < 0.75) return "inside";
  return y < 0.5 ? "before" : "after";
}

export function EditorCanvas({ html, zoom, ...handlers }: Handlers & { html: string; zoom: number | "fit" }) {
  const { doc, selected, select, choose, picking, device, duplicate, remove, shift, toggleHidden, openMusic } =
    useEditor();
  /** Starts a drag of the selected element. Null when it can't be moved. */
  const grab = useRef<Grab | null>(null);
  const [dragging, setDragging] = useState(false);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  // Built in the browser (it needs DOMParser), so the iframe only appears after the first render.
  const [srcDoc, setSrcDoc] = useState<string | null>(null);
  useEffect(() => setSrcDoc(editableHtml(html)), [html]);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [, setTick] = useState(0);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  // The menu is placed from iframe coordinates, so it needs the current scale and position
  const geometry = useRef({ scale: 1, left: 0 });
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  const selectRef = useRef(select);
  selectRef.current = select;
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  // Kept here and not on the page itself, which undo replaces
  const wired = useRef<Document | null>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const deviceWidth = DEVICES[device].width;
  const fitScale = size.width ? Math.min(1, (size.width - GUTTER * 2) / deviceWidth) : 1;
  const scale = zoom === "fit" ? fitScale : zoom;
  const frameHeight = Math.max(200, (size.height - GUTTER) / scale);

  // Wire up the page (once; it can be called again for the same page).
  function onLoad() {
    const d = frameRef.current?.contentDocument;
    if (!d || wired.current === d) return;
    wired.current = d;
    const h = () => handlersRef.current;
    const editing = () => d.querySelector<HTMLElement>("[data-sl-editing]");

    const stopEditing = () => {
      if (!editing()) return;
      clearEditorAttrs(d, "data-sl-editing");
      setTick((t) => t + 1);
      h().onTextEdited();
    };

    const startEditing = (el: HTMLElement, x: number, y: number) => {
      el.setAttribute("contenteditable", "true");
      el.setAttribute("data-sl-editing", "");
      setTick((t) => t + 1);
      el.focus();
      const range = d.caretRangeFromPoint?.(x, y);
      if (range) {
        const sel = d.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    };

    d.addEventListener("mouseover", (e) => {
      const el = pickable(e.target, d);
      clearEditorAttrs(d, "data-sl-hover");
      if (el !== d.body) el.setAttribute("data-sl-hover", "");
    });
    d.addEventListener("mouseleave", () => clearEditorAttrs(d, "data-sl-hover"));

    // Dragging the selected element moves it. A section taller than half the screen moves only by its handle:
    // a drag that starts on one is nearly always a mistake
    let pressed: { x: number; y: number } | null = null;
    d.addEventListener("pointerdown", (e) => {
      const el = selectedRef.current;
      pressed = null;
      if (e.button !== 0 || !grab.current || editing() || !el?.contains(e.target as Node)) return;
      if (el.getBoundingClientRect().height > (d.defaultView?.innerHeight ?? 0) / 2) return;
      pressed = { x: e.clientX, y: e.clientY };
      grab.current(e);
    });
    // The browser's own dragging of photos and links would take over
    d.addEventListener("dragstart", (e) => {
      if (pressed) e.preventDefault();
    });

    d.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        // The end of a drag is not a click
        const moved = pressed && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) * geometry.current.scale > 4;
        pressed = null;
        if (moved) return;
        const current = editing();
        if (current?.contains(e.target as Node)) return;
        stopEditing();
        chooseRef.current(pickable(e.target, d));
      },
      true,
    );

    d.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      const el = pickable(e.target, d);
      selectRef.current(el);
      const { scale: s, left } = geometry.current;
      setMenu({ x: left + e.clientX * s, y: GUTTER / 2 + e.clientY * s });
    });
    d.addEventListener("mousedown", () => setMenu(null));
    d.addEventListener("scroll", () => setMenu(null), true);

    d.addEventListener("dblclick", (e) => {
      const el = pickable(e.target, d);
      if (el === d.body || !isTextElement(el)) return;
      e.preventDefault();
      selectRef.current(el);
      startEditing(el, e.clientX, e.clientY);
    });

    d.addEventListener("focusout", (e) => {
      if ((e.target as Element)?.hasAttribute?.("data-sl-editing")) stopEditing();
    });

    d.addEventListener("paste", (e) => {
      if (!editing()) return;
      e.preventDefault();
      d.execCommand("insertText", false, e.clipboardData?.getData("text/plain") ?? "");
    });

    d.addEventListener("keydown", (e) => {
      if (editing()) {
        if (
          e.key === "Escape" ||
          (e.key === "Enter" && !e.shiftKey && /^H[1-6]$|^A$|^BUTTON$/.test(editing()!.tagName))
        ) {
          e.preventDefault();
          stopEditing();
          return;
        }
        if (!((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s")) return;
      }
      h().onKey(e);
    });

    d.addEventListener("submit", (e) => e.preventDefault(), true);
    d.addEventListener("scroll", () => setTick((t) => t + 1), true);
    // Photos and fonts that arrive later move things about
    d.addEventListener("load", () => setTick((t) => t + 1), true);
    d.addEventListener("wheel", (e) => onWheelRef.current(e), { passive: false });

    // Blocks dragged in from the Insert panel.
    d.addEventListener("dragover", (e) => {
      if (!e.dataTransfer?.types.includes(BLOCK_MIME)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      const el = pickable(e.target, d);
      clearEditorAttrs(d, "data-sl-drop");
      el.setAttribute("data-sl-drop", dropPosition(el, e.clientY));
    });
    d.addEventListener("dragleave", (e) => {
      if (!e.relatedTarget) clearEditorAttrs(d, "data-sl-drop");
    });
    d.addEventListener("drop", (e) => {
      const id = e.dataTransfer?.getData(BLOCK_MIME);
      clearEditorAttrs(d, "data-sl-drop");
      if (!id) return;
      e.preventDefault();
      const el = pickable(e.target, d);
      h().onDropBlock(id, el, dropPosition(el, e.clientY));
    });

    h().onReady(d);
  }

  // Start as soon as the page's HTML is there. The frame's own load event also waits for every photo
  // and font, which on slow internet would leave the editor empty for a long time.
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;
  useEffect(() => {
    if (srcDoc === null) return;
    const timer = setInterval(() => {
      const d = frameRef.current?.contentDocument;
      // Before the page arrives, the frame holds an empty "about:blank"
      if (d?.URL !== "about:srcdoc" || d.readyState === "loading") return;
      clearInterval(timer);
      onLoadRef.current();
    }, 50);
    return () => clearInterval(timer);
  }, [srcDoc]);

  // Keep the floating toolbar next to the selection.
  useEffect(() => {
    const onResize = () => setTick((t) => t + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  function onWheel(e: WheelEvent) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault(); // the browser would zoom the whole editor
    const next = geometry.current.scale * Math.exp(-e.deltaY / 500);
    handlersRef.current.onZoom(Math.round(Math.min(2, Math.max(0.2, next)) * 100) / 100);
  }
  const onWheelRef = useRef(onWheel);
  onWheelRef.current = onWheel;
  useEffect(() => {
    const box = boxRef.current;
    const listener = (e: WheelEvent) => onWheelRef.current(e);
    box?.addEventListener("wheel", listener, { passive: false });
    return () => box?.removeEventListener("wheel", listener);
  }, []);
  useEffect(() => handlersRef.current.onScale(scale), [scale]);

  const frameLeft = Math.max(GUTTER, (size.width - deviceWidth * scale) / 2);
  geometry.current = { scale, left: frameLeft };
  let toolbar: { top: number; left: number; width: number; height: number } | null = null;
  if (doc && selected && selected !== doc.body && selected.isConnected && !picking) {
    const r = selected.getBoundingClientRect();
    const visible = r.bottom > 0 && r.top < frameHeight && r.width > 0;
    if (visible)
      toolbar = {
        top: GUTTER / 2 + r.top * scale,
        left: frameLeft + r.left * scale,
        width: r.width * scale,
        height: r.height * scale,
      };
  }

  return (
    <div
      ref={boxRef}
      data-canvas
      className={cn(
        "relative min-h-0 min-w-0 flex-1 rounded-2xl border border-zinc-200 bg-zinc-50",
        // At "Fit" the whole page is in view. It only scrolls after zooming in
        zoom === "fit" ? "overflow-hidden" : "overflow-auto",
        "bg-[radial-gradient(var(--color-zinc-200)_1px,transparent_1px)] bg-[size:20px_20px]",
      )}
    >
      <div
        className="absolute shadow-[0_1px_3px_rgba(0,0,0,.08),0_12px_40px_-12px_rgba(0,0,0,.18)] transition-[width] duration-200"
        style={{ top: GUTTER / 2, left: frameLeft, width: deviceWidth * scale, height: frameHeight * scale }}
      >
        {srcDoc !== null && (
          <iframe
            ref={frameRef}
            srcDoc={srcDoc}
            title="Page being edited"
            sandbox="allow-same-origin"
            onLoad={onLoad}
            className="origin-top-left border-0 bg-[#fff]"
            style={{ width: deviceWidth, height: frameHeight, transform: `scale(${scale})` }}
          />
        )}
        {!doc && <div className="absolute inset-0 animate-pulse bg-white" />}
      </div>

      {toolbar && selected && !isPart(selected) && !selected.hasAttribute("data-sl-editing") && (
        // Cut off at the canvas's edges, so a long element does not make the canvas scroll
        <div
          className="pointer-events-none absolute top-0 left-0 overflow-hidden"
          style={{ width: Math.max(size.width, frameLeft + deviceWidth * scale), height: size.height }}
        >
          <TransformBox
            el={selected}
            rect={toolbar}
            scale={scale}
            origin={{ left: frameLeft, top: GUTTER / 2 }}
            canvasHeight={frameHeight * scale}
            grab={grab}
            onDragging={setDragging}
            onChange={() => setTick((t) => t + 1)}
          />
        </div>
      )}
      {menu && (
        <ContextMenu
          x={Math.max(8, Math.min(menu.x, size.width + (boxRef.current?.scrollLeft ?? 0) - MENU.width))}
          y={Math.max(8, Math.min(menu.y, size.height - MENU.height))}
          onClose={() => setMenu(null)}
        />
      )}
      {toolbar && selected && !dragging && (
        <SelectionToolbar
          rect={toolbar}
          right={size.width + (boxRef.current?.scrollLeft ?? 0)}
          onSong={selected.closest("[data-storyly-music]") ? openMusic : undefined}
          name={kindName(selected)}
          onParent={() => selected.parentElement && select(selected.parentElement)}
          onUp={() => shift(selected, -1)}
          onDown={() => shift(selected, 1)}
          onDuplicate={() => duplicate(selected)}
          onHide={() => toggleHidden(selected)}
          onDelete={() => remove(selected)}
        />
      )}
    </div>
  );
}

function SelectionToolbar({
  rect,
  right,
  name,
  onSong,
  ...actions
}: {
  rect: { top: number; left: number; width: number; height: number };
  /** The canvas's right edge: the toolbar always stays inside it. */
  right: number;
  name: string;
  /** For the music button. */
  onSong?: () => void;
  onParent: () => void;
  onUp: () => void;
  onDown: () => void;
  onDuplicate: () => void;
  onHide: () => void;
  onDelete: () => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => setWidth(bar.current?.offsetWidth ?? 0), [name, onSong]);
  const above = rect.top > 52;
  const buttons = [
    { label: "Select parent", icon: CornerLeftUp, run: actions.onParent },
    { label: "Move up (Alt+↑)", icon: ArrowUp, run: actions.onUp },
    { label: "Move down (Alt+↓)", icon: ArrowDown, run: actions.onDown },
    { label: "Duplicate (Ctrl+D)", icon: Copy, run: actions.onDuplicate },
    { label: "Hide", icon: EyeOff, run: actions.onHide },
    { label: "Delete (Del)", icon: Trash2, run: actions.onDelete },
  ];
  return (
    <div
      className="pointer-events-none absolute z-10 flex"
      style={{ top: above ? rect.top - 46 : rect.top + 8, left: Math.max(8, Math.min(rect.left, right - width - 8)) }}
    >
      <div
        ref={bar}
        data-selection-toolbar
        className="pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-xl border border-zinc-200 bg-white p-1 whitespace-nowrap text-zinc-900 shadow-xl"
      >
        <span className="px-2 text-[11px] font-medium text-zinc-500">{name}</span>
        {onSong && (
          <button
            type="button"
            onClick={onSong}
            className="flex h-7 items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 text-[11px] font-semibold text-white hover:bg-zinc-800"
          >
            <Music size={12} aria-hidden /> Change song
          </button>
        )}
        {buttons.map(({ label, icon: Icon, run }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            onClick={run}
            className="flex size-7 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Icon size={13} aria-hidden />
          </button>
        ))}
      </div>
    </div>
  );
}
