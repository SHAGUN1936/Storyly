"use client";

// The simple editor: only the page, filling the window, on phones and laptops alike.
//
// Pressing something shows its controls right next to it (EditBubble); text is typed straight onto the page.
// The only other thing on the screen is one small button with save, undo, preview, details and close.
// See editors.tsx for where it is used. New templates are built in the advanced editor (components/editor).
//
// The page is in an iframe with "allow-same-origin" but no scripts: the template's code never runs here, and the
// editor changes the page directly. Every change is kept as an HTML snapshot for undo.

import {
  Ellipsis,
  Eye,
  EyeOff,
  Monitor,
  Redo2,
  Save,
  Settings2,
  Smartphone,
  Tablet,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { FullPreview } from "@/components/editor/full-preview";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Spinner } from "@/components/ui/loader";
import {
  clearEditorAttrs,
  cloneForInsert,
  editableHtml,
  elementName,
  isElement,
  prepareEditorDoc,
  restore,
  serialize,
} from "@/lib/editor/dom";
import {
  findTarget,
  hiddenParts,
  prepareInline,
  readParts,
  readText,
  replaceMedia,
  setText,
  targetOf,
  type Scope,
  type Target,
} from "@/lib/editor/inline";
import { applyView, isPart, listPages, listPopups } from "@/lib/editor/pages";
import { findUnsaved, forgetUnsaved, keepUnsaved, type Recovered } from "@/lib/editor/recovery";
import { ensureRuntimeStyle, ensureSiteScript } from "@/lib/editor/runtime";
import { isVideoUrl, RECIPIENT_ATTR, type Slot } from "@/lib/site-template";
import type { SongStep } from "@/components/app/song-picker";
import { uploadFile } from "@/lib/upload";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";
import { EditBubble, EditHint } from "./edit-bubble";

const HISTORY_LIMIT = 60;
/** The longest text an editable part can have (see slotSchema). */
const TEXT_MAX = 2000;
const DEVICE_ICONS = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };

/** What is saved: the whole page, and what each editable part that was changed now says. */
export type Edited = { html: string; changed: Record<string, string> };
export type SaveResult = { ok: boolean; message: string };

export type MenuItem = { label: string; icon: LucideIcon; run: () => void };

type Props = {
  document: string;
  title: string;
  scope: Scope;
  slots?: Slot[];
  /** Keeps unsaved work in this browser under this name. Left out for pages that don't exist yet. */
  workId?: string;
  saveLabel: string;
  /** Save can be pressed even when nothing was changed (to create a page as it is). */
  canAlwaysSave?: boolean;
  /** Something outside the page (its date) was changed and isn't saved yet. */
  detailsChanged?: boolean;
  /** Returns null when saving was called off. */
  onSave: (edited: Edited) => Promise<SaveResult | null>;
  onExit: () => void;
  /** Shown in the menu under "Details". */
  details?: React.ReactNode;
  menu?: MenuItem[];
};

type Step = { html: string };

export function InlineEditor(props: Props) {
  const { scope, slots, workId, title, detailsChanged = false } = props;
  useScrollLock(true);
  // Saving refreshes the route with the saved page. The editor keeps the one it opened with
  const [opened] = useState(props.document);
  const [srcDoc, setSrcDoc] = useState<string | null>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [typing, setTyping] = useState(false);
  /** Something was pressed, so the hint has done its job. */
  const [touched, setTouched] = useState(false);
  const [uploading, setUploading] = useState<{ el: HTMLElement; percent: number } | null>(null);
  const [changed, setChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [recovered, setRecovered] = useState<Recovered | null>(null);
  const [view, setView] = useState<{ page: string | null; popup: string | null }>({ page: null, popup: null });
  const [tick, setTick] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const history = useRef({ stack: [] as Step[], index: -1, key: "", at: 0 });
  const savedHtml = useRef("");
  const openedValues = useRef<Record<string, string>>({});
  const dirty = changed || detailsChanged;
  const [songStep, setSongStep] = useState<SongStep>("");
  /** The song's popup is open: nothing else works, so it is only closed with its own buttons. */
  const frozen = target?.kind === "song" && target.el.isConnected;
  /** The same, for what was started before it opened (a photo's upload, a message's Undo). */
  const frozenNow = useRef(false);
  useEffect(() => {
    frozenNow.current = frozen;
  });
  const move = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => setSrcDoc(editableHtml(opened)), [opened]);

  // ---------- Changes and undo ----------

  const snapshot = useCallback((d: Document) => {
    ensureSiteScript(d);
    return serialize(d);
  }, []);

  const commit = useCallback(
    (key = "") => {
      if (!doc) return;
      const html = snapshot(doc);
      const h = history.current;
      const now = Date.now();
      if (html !== h.stack[h.index]?.html) {
        const last = h.index > 0 && h.index === h.stack.length - 1;
        if (last && key && key === h.key && now - h.at < 1000) h.stack[h.index] = { html };
        else {
          h.stack = [...h.stack.slice(0, h.index + 1), { html }].slice(-HISTORY_LIMIT);
          h.index = h.stack.length - 1;
        }
      }
      h.key = key;
      h.at = now;
      setChanged(html !== savedHtml.current);
      move();
    },
    [doc, snapshot, move],
  );

  /** Ends typing: the text is tidied, shown everywhere it is used, and recorded. */
  const stopTyping = useCallback(() => {
    const el = doc?.querySelector<HTMLElement>("[data-sl-editing]");
    if (!doc || !el) return;
    clearEditorAttrs(doc, "data-sl-editing");
    const slot = targetOf(el, scope)?.slot;
    if (slot || !el.children.length) {
      const text = readText(el);
      if (slot && text.length > TEXT_MAX) toast.info(`Shortened to ${TEXT_MAX} characters`);
      // Only when it was really changed: the page's own line breaks in its code must stay as they are
      if (text !== el.dataset.slBefore) setText(el, slot ? text.slice(0, TEXT_MAX) : text);
    }
    delete el.dataset.slBefore;
    setTyping(false);
    commit();
  }, [doc, scope, commit]);

  const close = useCallback(() => {
    stopTyping();
    if (doc) clearEditorAttrs(doc, "data-sl-selected", "data-sl-hover");
    setTarget(null);
  }, [doc, stopTyping]);

  const setUp = useCallback(
    (d: Document) => {
      prepareEditorDoc(d);
      prepareInline(d, scope);
    },
    [scope],
  );

  const show = useCallback(
    (html: string) => {
      if (!doc) return;
      const y = doc.defaultView?.scrollY ?? 0;
      clearEditorAttrs(doc, "data-sl-selected", "data-sl-hover", "data-sl-editing");
      setTarget(null);
      setTyping(false);
      restore(doc, html);
      ensureRuntimeStyle(doc);
      setUp(doc);
      applyView(doc, view);
      doc.defaultView?.scrollTo(0, y);
      setChanged(html !== savedHtml.current);
      move();
    },
    [doc, setUp, view, move],
  );

  const travel = useCallback(
    (step: -1 | 1) => {
      if (frozenNow.current) return;
      stopTyping();
      const h = history.current;
      const next = h.stack[h.index + step];
      if (!next) return;
      h.index += step;
      h.key = "";
      show(next.html);
    },
    [stopTyping, show],
  );

  // ---------- Choosing something on the page ----------

  const choose = useCallback(
    (next: Target | null, at?: { x: number; y: number }) => {
      if (!doc || frozenNow.current) return;
      stopTyping();
      clearEditorAttrs(doc, "data-sl-selected", "data-sl-hover");
      setTarget(next);
      setTouched(true);
      move();
      if (!next) return;
      const { el, kind } = next;
      el.setAttribute("data-sl-selected", "");
      if (kind !== "text" || el.tagName === "BUTTON") return;
      // Straight into typing. This must happen during the press itself, or phones don't open their keyboard
      el.dataset.slBefore = readText(el);
      el.setAttribute("contenteditable", "true");
      el.setAttribute("data-sl-editing", "");
      // Pages mix languages: nearly every Hinglish word would be marked as a mistake
      el.setAttribute("spellcheck", "false");
      el.focus({ preventScroll: true });
      const range = at && doc.caretRangeFromPoint?.(at.x, at.y);
      const selection = doc.getSelection();
      if (range && el.contains(range.startContainer)) {
        selection?.removeAllRanges();
        selection?.addRange(range);
      } else {
        selection?.selectAllChildren(el);
        selection?.collapseToEnd();
      }
      setTyping(true);
    },
    [doc, stopTyping, move],
  );

  // ---------- Saving and leaving ----------

  const save = async () => {
    if (!doc || saving || uploading || (!dirty && !props.canAlwaysSave)) return;
    close();
    const html = snapshot(doc);
    const now = readParts(doc, slots ?? []);
    const edited = Object.fromEntries(Object.entries(now).filter(([id, v]) => v !== openedValues.current[id]));
    setSaving(true);
    try {
      const result = await props.onSave({ html, changed: edited });
      if (result?.ok) {
        savedHtml.current = html;
        const more = snapshot(doc) !== html;
        setChanged(more);
        if (workId && !more) forgetUnsaved(workId);
        toast.success(result.message);
      } else if (result) toast.error(result.message);
    } catch {
      toast.error("Could not save. Check your internet and try again.");
    }
    setSaving(false);
  };

  const exit = () => {
    close();
    if (dirty || uploading) setLeaving(true);
    else props.onExit();
  };

  const onKey = (e: KeyboardEvent) => {
    if (preview || leaving) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (frozen) {
      if (mod && key === "s") e.preventDefault();
      if (key === "escape" && !songStep) close();
      return;
    }
    if (mod && key === "s") {
      e.preventDefault();
      void save();
      return;
    }
    if (e.key === "Escape") return close();
    // While typing, undo belongs to the text
    const el = e.target as HTMLElement | null;
    const inField = !!el?.closest?.("input, textarea, [contenteditable]");
    if (inField || !mod || (key !== "z" && key !== "y")) return;
    e.preventDefault();
    travel(key === "y" || e.shiftKey ? 1 : -1);
  };

  // The page's listeners are added once, and always use the newest functions
  const live = useRef({ choose, close, commit, onKey, stopTyping });
  useEffect(() => {
    live.current = { choose, close, commit, onKey, stopTyping };
  });

  useEffect(() => {
    const listener = (e: KeyboardEvent) => live.current.onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  useEffect(() => {
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [move]);

  useEffect(() => {
    if (!dirty && songStep !== "unsaved") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, songStep]);

  // Unsaved work is kept in this browser. Once everything is saved (or undone), it is forgotten
  const kept = useRef(false);
  useEffect(() => {
    if (!workId || !doc || (!changed && !kept.current)) return;
    const timer = setTimeout(() => {
      kept.current = changed;
      if (changed) keepUnsaved(workId, serialize(doc));
      else forgetUnsaved(workId);
    }, 800);
    return () => clearTimeout(timer);
  }, [workId, doc, changed, tick]);

  useEffect(() => {
    if (doc) applyView(doc, view);
  }, [doc, view]);

  // ---------- The page ----------

  const wire = (d: Document) => {
    setUp(d);
    ensureRuntimeStyle(d);
    const html = snapshot(d);
    history.current = { stack: [{ html }], index: 0, key: "", at: 0 };
    savedHtml.current = html;
    openedValues.current = readParts(d, slots ?? []);
    applyView(d, view);

    const editing = () => d.querySelector("[data-sl-editing]");
    d.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isElement(e.target) || editing()?.contains(e.target)) return;
        const at = { x: e.clientX, y: e.clientY };
        // Pressing Enter on something counts as a click, but without a place
        const byKey = e.detail === 0;
        const next = byKey ? targetOf(e.target, scope) : findTarget(d, e.target, at.x, at.y, scope);
        live.current.choose(next, byKey ? undefined : at);
      },
      true,
    );
    d.addEventListener("keydown", (e) => {
      const el = editing();
      if (!el) {
        if (e.key === "Enter" && isElement(e.target) && e.target.hasAttribute("data-sl-tab")) {
          e.preventDefault();
          live.current.choose(targetOf(e.target, scope));
          return;
        }
        return live.current.onKey(e);
      }
      if (e.key === "Escape" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s")) {
        return live.current.onKey(e);
      }
      if (e.key !== "Enter") return;
      e.preventDefault();
      // A new line, always the same way. Headings and links stay on one unless Shift is held
      if (/^(H[1-6]|A)$/.test(el.tagName) && !e.shiftKey) live.current.close();
      else d.execCommand("insertLineBreak");
    });
    d.addEventListener("input", move);
    d.addEventListener("paste", (e) => {
      if (!editing()) return;
      e.preventDefault();
      d.execCommand("insertText", false, e.clipboardData?.getData("text/plain") ?? "");
    });
    for (const type of ["drop", "dragstart", "submit", "contextmenu"]) {
      d.addEventListener(type, (e) => (type === "contextmenu" && editing() ? undefined : e.preventDefault()), true);
    }
    d.addEventListener("mouseover", (e) => {
      clearEditorAttrs(d, "data-sl-hover");
      // Phones send this after a tap, and the outline would stay
      if (editing() || !isElement(e.target) || !matchMedia("(hover: hover)").matches) return;
      const under = findTarget(d, e.target, e.clientX, e.clientY, scope);
      if (under && under.kind !== "box") under.el.setAttribute("data-sl-hover", "");
    });
    d.addEventListener("mouseleave", () => clearEditorAttrs(d, "data-sl-hover"));
    d.addEventListener("scroll", move, { passive: true, capture: true });
    // Photos and fonts that arrive later move things about
    d.addEventListener("load", move, true);

    const unsaved = workId ? findUnsaved(workId) : null;
    if (unsaved && unsaved.html !== html) setRecovered(unsaved);
    else if (unsaved) forgetUnsaved(workId!);
    setDoc(d);
  };

  // Starts as soon as the page's HTML is there: the frame's own load event also waits for every photo and font
  const wireRef = useRef(wire);
  useEffect(() => {
    wireRef.current = wire;
  });
  useEffect(() => {
    if (srcDoc === null) return;
    const timer = setInterval(() => {
      const d = frame.current?.contentDocument;
      if (d?.URL !== "about:srcdoc" || d.readyState === "loading") return;
      clearInterval(timer);
      wireRef.current(d);
    }, 50);
    return () => clearInterval(timer);
  }, [srcDoc]);

  // ---------- What the bubble can do ----------

  async function upload(file: File) {
    if (!target || uploading) return;
    const { el, slot } = target;
    setUploading({ el, percent: 0 });
    try {
      const url = await uploadFile(file, (percent) => setUploading({ el, percent }));
      if (isVideoUrl(url) && slot && !slot.video) throw new Error("Only a photo can go here.");
      // Undo, or deleting it, while it was uploading
      if (!doc || !el.isConnected) throw new Error("That part of the page has changed. Please try again.");
      const shown = replaceMedia(el, url);
      commit();
      if (shown !== el) choose(targetOf(shown, scope));
    } catch (err) {
      toast.error((err as Error).message);
    }
    setUploading(null);
  }

  /** The page must always show the name it is for. */
  const holdsOnlyName = (el: HTMLElement) => {
    const names = Array.from(doc?.querySelectorAll(`[${RECIPIENT_ATTR}]`) ?? []);
    return names.length > 0 && names.every((name) => el.contains(name));
  };

  function remove() {
    if (!target) return;
    const { el } = target;
    if (isPart(el) || holdsOnlyName(el)) return void toast.info("This can't be deleted: the page needs it.");
    close();
    el.remove();
    commit();
    toast("Deleted", { action: { label: "Undo", onClick: () => travel(-1) } });
  }

  function hide(el: HTMLElement) {
    if (isPart(el) || holdsOnlyName(el)) return void toast.info("This can't be hidden: the page needs it.");
    close();
    el.setAttribute("data-storyly-hidden", "");
    commit();
    toast("Hidden. You can show it again from the menu.", { action: { label: "Undo", onClick: () => travel(-1) } });
  }

  function duplicate() {
    if (!target || !doc) return;
    if (isPart(target.el)) return void toast.info("Pages and popups can't be copied here.");
    const copy = cloneForInsert(target.el);
    target.el.after(copy);
    commit();
    choose(targetOf(copy, scope));
  }

  // Built in the browser: the server has no page to put it in
  if (srcDoc === null) return <div className="fixed inset-0 z-[80] bg-white" />;

  const h = history.current;
  return createPortal(
    <div ref={root} role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[80] bg-white">
      <iframe
        ref={frame}
        srcDoc={srcDoc}
        title="Page being edited"
        data-page-frame
        inert={frozen}
        sandbox="allow-same-origin"
        referrerPolicy="no-referrer"
        className="block size-full border-0 bg-[#fff]"
      />
      {!doc && (
        <div className="absolute inset-0 flex items-center justify-center bg-white text-zinc-500" role="status">
          <Spinner className="size-6" />
          <span className="sr-only">Opening the page</span>
        </div>
      )}
      {doc && !touched && <EditHint />}
      {frozen && <div data-frozen className="absolute inset-0 z-30 touch-none bg-zinc-950/45" aria-hidden />}
      {doc && target?.el.isConnected && !recovered && (
        <EditBubble
          // Fresh controls for each thing
          key={bubbleKey(target.el)}
          target={target}
          scope={scope}
          tick={tick}
          uploading={uploading && uploading.el === target.el ? uploading.percent : null}
          changed={(key) => {
            commit(key);
          }}
          close={close}
          upload={upload}
          duplicate={duplicate}
          remove={remove}
          hide={hide}
          songStep={songStep}
          onSongStep={setSongStep}
        />
      )}

      {recovered && (
        <div
          role="alertdialog"
          aria-label="Unsaved changes found"
          className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-950/40 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <p className="font-semibold text-zinc-900">You have unsaved changes</p>
            <p className="mt-1 text-sm leading-6 text-zinc-600">
              From {new Date(recovered.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}, kept
              in this browser.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (workId) forgetUnsaved(workId);
                  setRecovered(null);
                }}
                className="h-11 cursor-pointer rounded-xl border border-zinc-200 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                Discard
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  show(recovered.html);
                  setRecovered(null);
                  commit();
                }}
                className="h-11 cursor-pointer rounded-xl bg-zinc-900 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                Bring them back
              </button>
            </div>
          </div>
        </div>
      )}

      {doc && !recovered && (
        <Corner
          hidden={typing}
          frozen={frozen}
          dirty={dirty}
          saving={saving}
          busy={!!uploading}
          saveLabel={props.saveLabel}
          canAlwaysSave={!!props.canAlwaysSave}
          onOpen={close}
          onSave={save}
          details={props.details}
          items={(closeMenu) => {
            const pages = listPages(doc);
            const popups = listPopups(doc);
            const run = (fn: () => void) => () => {
              closeMenu();
              fn();
            };
            const go = (next: typeof view) =>
              run(() => {
                close();
                setView(next);
                doc.defaultView?.scrollTo(0, 0);
                move();
              });
            return [
              { label: "Undo", icon: Undo2, run: () => travel(-1), off: h.index <= 0 },
              { label: "Redo", icon: Redo2, run: () => travel(1), off: h.index >= h.stack.length - 1 },
              { label: "Preview", icon: Eye, run: run(() => setPreview(snapshot(doc))) },
              ...(pages.length > 1
                ? pages.map((p) => ({ label: `Page: ${p.name}`, icon: Monitor, run: go({ page: p.id, popup: null }) }))
                : []),
              ...popups.map((p) => ({
                label: view.popup === p.id ? `Close popup: ${p.name}` : `Popup: ${p.name}`,
                icon: Settings2,
                run: go({ ...view, popup: view.popup === p.id ? null : p.id }),
              })),
              ...(scope === "all"
                ? hiddenParts(doc).map((el) => ({
                    label: `Show “${elementName(el)}”`,
                    icon: EyeOff,
                    run: run(() => {
                      el.removeAttribute("data-storyly-hidden");
                      el.scrollIntoView({ block: "center" });
                      commit();
                    }),
                  }))
                : []),
              ...(props.menu ?? []).map((item) => ({ ...item, run: run(item.run) })),
              { label: "Close editor", icon: X, run: run(exit) },
            ];
          }}
        />
      )}

      {preview && <FullPreview html={preview} device="desktop" icons={DEVICE_ICONS} onClose={() => setPreview(null)} />}
      <ConfirmDialog
        open={leaving}
        title="Close without saving?"
        message={workId ? "Your latest changes have not been saved." : "What you changed here will be lost."}
        confirmLabel="Close"
        onCancel={() => setLeaving(false)}
        onConfirm={() => {
          if (workId) forgetUnsaved(workId);
          props.onExit();
        }}
      />
    </div>,
    document.body,
  );
}

/** A different key for each element, so its bubble starts fresh. */
const keys = new WeakMap<Element, number>();
let lastKey = 0;
function bubbleKey(el: Element) {
  if (!keys.has(el)) keys.set(el, ++lastKey);
  return keys.get(el)!;
}

type CornerItem = MenuItem & { off?: boolean };

/** The one button that isn't part of the page. It opens the menu, and Save appears beside it when there is something to save. */
function Corner({
  hidden,
  frozen,
  dirty,
  saving,
  busy,
  saveLabel,
  canAlwaysSave,
  onOpen,
  onSave,
  details,
  items,
}: {
  /** While typing: the phone's keyboard needs the room. */
  hidden: boolean;
  /** Behind the song's popup. */
  frozen: boolean;
  dirty: boolean;
  saving: boolean;
  /** A file is uploading. */
  busy: boolean;
  saveLabel: string;
  canAlwaysSave: boolean;
  onOpen: () => void;
  onSave: () => void;
  details?: React.ReactNode;
  items: (close: () => void) => CornerItem[];
}) {
  const [open, setOpen] = useState<"" | "menu" | "details">("");
  const box = useRef<HTMLDivElement>(null);
  const close = () => setOpen("");
  const row =
    "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-zinc-800 hover:bg-zinc-100 disabled:cursor-default disabled:text-zinc-400 disabled:hover:bg-transparent";

  return (
    <>
      {open && <div className="absolute inset-0 z-20" onPointerDown={close} aria-hidden />}
      <div
        ref={box}
        data-corner
        inert={frozen}
        className={cn(
          "absolute bottom-[max(14px,env(safe-area-inset-bottom))] left-3.5 z-20 transition-opacity",
          hidden && "pointer-events-none invisible opacity-0",
        )}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !open) return;
          e.stopPropagation();
          close();
        }}
      >
        {open && (
          <div
            data-corner-menu
            className="absolute bottom-full left-0 mb-2.5 max-h-[min(70dvh,560px)] w-72 max-w-[calc(100vw-28px)] animate-fade-in overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white p-1.5 text-zinc-900 shadow-[0_18px_50px_-12px_rgba(0,0,0,.45)]"
          >
            {open === "menu" && (
              <>
                {details && (
                  <button type="button" className={row} onClick={() => setOpen("details")}>
                    <Settings2 size={17} className="shrink-0 text-zinc-500" aria-hidden /> Details
                  </button>
                )}
                {items(close).map(({ label, icon: Icon, run, off }) => (
                  <button key={label} type="button" className={row} disabled={off} onClick={run}>
                    <Icon size={17} className="shrink-0 text-zinc-500" aria-hidden />
                    <span className="min-w-0 truncate">{label}</span>
                  </button>
                ))}
              </>
            )}
            {open === "details" && <div className="p-2">{details}</div>}
          </div>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Menu"
            aria-expanded={!!open}
            onClick={() => {
              onOpen();
              setOpen(open ? "" : "menu");
            }}
            className="flex size-12 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-zinc-950/90 text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105 active:scale-95"
          >
            {open ? <X size={20} aria-hidden /> : <Ellipsis size={22} aria-hidden />}
          </button>
          {(dirty || canAlwaysSave) && (
            <button
              type="button"
              onClick={() => {
                close();
                onSave();
              }}
              disabled={saving || busy}
              className="flex h-12 animate-fade-in cursor-pointer items-center gap-2 rounded-full border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-950 shadow-xl transition-transform hover:scale-[1.03] active:scale-95 disabled:cursor-default disabled:opacity-80"
            >
              {saving ? <Spinner className="size-4" /> : <Save size={16} aria-hidden />}
              {saving ? "Saving…" : busy ? "Uploading…" : saveLabel}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
