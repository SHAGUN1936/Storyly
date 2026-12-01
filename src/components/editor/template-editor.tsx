"use client";

// Full-screen template editor.
//
//   top bar     back, name, page, device, search (Ctrl+K), undo/redo, preview, publish, save
//   left        panel buttons and the open panel (resizable)
//   middle      the canvas, and the animation timeline below it
//   right       the inspector: Content, Design, Motion (resizable)
//   bottom      where the selection is, outlines, timeline, focus mode, zoom
//
// The page lives in the canvas iframe and is edited in place; every change is recorded as an HTML
// snapshot for undo/redo. Saving sends the whole page to the server, which re-reads its editable parts.

import {
  CalendarHeart,
  ArrowLeft,
  Eye,
  Files,
  Film,
  History,
  Keyboard,
  Layers,
  Monitor,
  Music,
  Maximize2,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Settings2,
  Smartphone,
  Sparkles,
  SquareDashed,
  Tablet,
  Undo2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveMyPageDesign } from "@/app/(app)/(user)/_actions/pages";
import { saveTemplateDesign, setPublished } from "@/app/(app)/admin/_actions/templates";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BLOCKS } from "@/lib/editor/blocks";
import {
  clearEditorAttrs,
  cloneForInsert,
  elementAt,
  elementName,
  isElement,
  isPickable,
  pathOf,
  prepareEditorDoc,
  restore,
  serialize,
  setStyle as writeStyle,
} from "@/lib/editor/dom";
import { moveValue, readMove } from "./transform-box";
import { applyView, isPart, listPages, listPopups, scrollTargets } from "@/lib/editor/pages";
import { findUnsaved, forgetUnsaved, keepUnsaved, type Recovered } from "@/lib/editor/recovery";
import { ensureCountdownScript, ensureRuntimeStyle, ensureSiteScript } from "@/lib/editor/runtime";
import { FEATURE_ATTR } from "@/lib/site-template";
import type { SongStep } from "@/components/app/song-picker";
import { uploadFile } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { CommandPalette, type Command } from "./command-palette";
import { IconButton } from "./controls";
import { Dropdown } from "@/components/ui/dropdown";
import { EditorCanvas } from "./editor-canvas";
import { DEVICES, EditorContext, type Device, type DropPosition, type EditorApi, type View } from "./editor-context";
import { FeaturesPanel } from "./features-panel";
import { FullPreview } from "./full-preview";
import { HistoryPanel, stepLabel, type HistoryStep } from "./history-panel";
import { BLOCK_ICONS, InsertPanel } from "./insert-panel";
import { Inspector } from "./inspector";
import { LayersPanel } from "./layers-panel";
import { MusicPanel } from "./music-panel";
import { PageDetailsPanel, type PageDetails } from "./page-details-panel";
import { PagesPanel } from "./pages-panel";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { SettingsPanel, type TemplateDetails } from "./settings-panel";
import { SidePanel } from "./side-panel";
import { StatusBar } from "./status-bar";
import { ThemePanel } from "./theme-panel";
import { Timeline } from "./timeline";

export type EditorTemplate = TemplateDetails & { published: boolean; document: string };

const PANELS = [
  { id: "details", label: "Details", icon: CalendarHeart },
  { id: "pages", label: "Pages", icon: Files },
  { id: "layers", label: "Layers", icon: Layers },
  { id: "insert", label: "Insert", icon: Plus },
  { id: "features", label: "Features", icon: Sparkles },
  { id: "music", label: "Music", icon: Music },
  { id: "theme", label: "Theme", icon: Palette },
  { id: "history", label: "History", icon: History },
  { id: "settings", label: "Settings", icon: Settings2 },
] as const;
type PanelId = (typeof PANELS)[number]["id"];

const DEVICE_ICONS = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };
const HISTORY_LIMIT = 100;

type Props = {
  template: EditorTemplate;
  /** Set when this edits one published page instead of a template. `template` then describes that page. */
  page?: PageDetails;
};

export function TemplateEditor({ template, page }: Props) {
  const router = useRouter();
  const pageId = page?.id;
  // Saving refreshes this route with the saved design. The canvas must keep the one it opened with:
  // loading it again would drop newer edits and the undo history.
  const [openedDocument] = useState(template.document);
  const home = pageId ? "/my-videos" : "/admin/templates";
  // Name, category and publishing belong to templates; a page is always live
  const panels = PANELS.filter((p) => p.id !== (page ? "settings" : "details"));
  const [doc, setDoc] = useState<Document | null>(null);
  const [selected, setSelected] = useState<HTMLElement | null>(null);
  const [version, setVersion] = useState(0);
  const [device, setDevice] = useState<Device>("desktop");
  const [zoom, setZoom] = useState<number | "fit">("fit");
  const [panel, setPanel] = useState<PanelId | null>(page ? "details" : "layers");
  const [songStep, setSongStep] = useState<SongStep>("");
  /** A song is being changed: only the Music panel works until that is finished. */
  const frozen = songStep !== "";
  /** The same, for messages shown before (their Undo button). */
  const frozenNow = useRef(false);
  useEffect(() => {
    frozenNow.current = frozen;
  });
  const [focus, setFocus] = useState(false);
  const [timeline, setTimeline] = useState(false);
  const [outlines, setOutlines] = useState(false);
  const [searching, setSearching] = useState(false);
  const [recovered, setRecovered] = useState<Recovered | null>(null);
  const [picking, setPicking] = useState(false);
  const onPicked = useRef<((el: HTMLElement) => void) | null>(null);
  const scale = useRef(1);
  const [preview, setPreview] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [published, setPublishedState] = useState(template.published);
  const [leaving, setLeaving] = useState(false);
  const [view, setViewState] = useState<View>({ page: null, popup: null });
  const [viewRoot, setViewRoot] = useState<HTMLElement | null>(null);
  const [saving, startSaving] = useTransition();
  const [publishing, startPublishing] = useTransition();

  const history = useRef({ stack: [] as HistoryStep[], index: -1, key: "", at: 0 });
  const savedHtml = useRef("");
  const clipboard = useRef<string | null>(null);
  const styleClipboard = useRef<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const bump = () => setVersion((v) => v + 1);

  const select = useCallback<EditorApi["select"]>(
    (el, opts) => {
      if (!doc) return;
      clearEditorAttrs(doc, "data-sl-selected");
      const target = el && el !== doc.body ? el : null;
      target?.setAttribute("data-sl-selected", "");
      if (target && opts?.scroll) target.scrollIntoView({ block: "center", behavior: "smooth" });
      setSelected(target);
    },
    [doc],
  );

  const commit = useCallback<EditorApi["commit"]>(
    (key) => {
      if (!doc) return;
      ensureSiteScript(doc);
      const html = serialize(doc);
      const h = history.current;
      const now = Date.now();
      if (html !== h.stack[h.index]?.html) {
        const step = { html, label: stepLabel(key), at: now };
        // Adds to the last step only when nothing was undone since, and never to the opened page
        const last = h.index > 0 && h.index === h.stack.length - 1;
        if (last && key && key === h.key && now - h.at < 1000) h.stack[h.index] = step;
        else {
          h.stack = [...h.stack.slice(0, h.index + 1), step].slice(-HISTORY_LIMIT);
          h.index = h.stack.length - 1;
        }
      }
      h.key = key ?? "";
      h.at = now;
      setDirty(html !== savedHtml.current);
      bump();
    },
    [doc],
  );

  const goTo = (index: number) => {
    const h = history.current;
    if (!doc || frozenNow.current || index < 0 || index >= h.stack.length) return;
    h.index = index;
    h.key = "";
    const path = selected ? pathOf(selected) : null;
    restore(doc, h.stack[index].html);
    const el = path && elementAt(doc, path);
    select(el && isPickable(el) ? el : null);
    setDirty(h.stack[index].html !== savedHtml.current);
    bump();
  };
  const travel = (step: -1 | 1) => goTo(history.current.index + step);

  // ---------- Choosing an element on the page ----------

  const stopPicking = () => {
    onPicked.current = null;
    setPicking(false);
  };

  // Set again after each edit: undo replaces the whole page
  useEffect(() => {
    doc?.documentElement.toggleAttribute("data-sl-outlines", outlines);
    doc?.documentElement.toggleAttribute("data-sl-picking", picking);
  }, [doc, version, outlines, picking]);

  // ---------- Unsaved work, kept in this browser ----------

  const workId = pageId ? `page-${pageId}` : `template-${template.id}`;
  const kept = useRef(false);
  useEffect(() => {
    if (!doc || (!dirty && !kept.current)) return;
    const timer = setTimeout(() => {
      kept.current = dirty;
      if (dirty) keepUnsaved(workId, serialize(doc));
      else forgetUnsaved(workId);
    }, 800);
    return () => clearTimeout(timer);
  }, [doc, dirty, version, workId]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function recover() {
    if (!doc || !recovered) return;
    select(null);
    restore(doc, recovered.html);
    ensureRuntimeStyle(doc);
    setRecovered(null);
    commit("recover");
  }

  useEffect(() => {
    if (doc) setViewRoot(applyView(doc, view));
  }, [doc, view, version]);

  const setView: EditorApi["setView"] = (next) => {
    // A new page closes any popup; nothing stays selected across pages
    setViewState((v) => ("page" in next ? { page: next.page ?? null, popup: null } : { ...v, ...next }));
    select(null);
  };

  /** Where new blocks go when nothing is selected: the open popup's box, the current page, or the body. */
  const container = () => {
    if (!doc || !viewRoot) return doc?.body ?? null;
    return viewRoot.querySelector<HTMLElement>("[data-storyly-popup-box]") ?? viewRoot;
  };

  function onReady(d: Document) {
    prepareEditorDoc(d);
    ensureRuntimeStyle(d);
    const html = serialize(d);
    history.current = { stack: [{ html, label: "Opened", at: Date.now() }], index: 0, key: "", at: 0 };
    savedHtml.current = html;
    const unsaved = findUnsaved(workId);
    if (unsaved && unsaved.html !== html) setRecovered(unsaved);
    else if (unsaved) forgetUnsaved(workId);
    setDoc(d);
  }

  // ---------- Element actions ----------

  const place = (node: HTMLElement, target: HTMLElement, position: DropPosition) => {
    if (position === "inside") target.append(node);
    else if (position === "before") target.before(node);
    else target.after(node);
  };

  const insertHtml: EditorApi["insertHtml"] = (html, target, opts) => {
    if (!doc) return;
    const tpl = doc.createElement("template");
    tpl.innerHTML = html.trim();
    const nodes = Array.from(tpl.content.children) as HTMLElement[];
    if (!nodes.length) return toast.error("Nothing to add");
    let node = nodes[0];
    if (nodes.length > 1) {
      node = doc.createElement("div");
      node.append(...nodes);
    }
    if (target) place(node, target.el, target.position);
    else if (selected && !isPart(selected)) selected.after(node);
    else (selected ?? container() ?? doc.body).append(node);
    if (opts?.countdown) ensureCountdownScript(doc);
    select(node, { scroll: true });
    commit();
  };

  const api: EditorApi = {
    doc,
    selected,
    select,
    choose: (el, opts) => {
      const onPick = onPicked.current;
      if (!onPick) return select(el, opts);
      if (!el || el === doc?.body) return;
      stopPicking();
      onPick(el);
    },
    picking,
    onSongStep: setSongStep,
    openMusic: () => {
      setFocus(false);
      setPanel("music");
    },
    pickTarget: (onPick) => {
      onPicked.current = onPick;
      setPicking(true);
    },
    view,
    setView,
    viewRoot,
    version,
    device,
    mobile: device === "mobile",
    commit,
    setStyle: (el, prop, value) => {
      writeStyle(el, prop, value, device === "mobile");
      commit(`style:${prop}`);
    },
    insertHtml,
    move: (el, target, position) => {
      place(el, target, position);
      select(el);
      commit();
    },
    duplicate: (el) => {
      if (isPart(el)) return void toast.info("Duplicate pages and popups from the Pages panel");
      const copy = cloneForInsert(el);
      el.after(copy);
      select(copy);
      commit();
    },
    remove: (el) => {
      if (!doc || el === doc.body) return;
      if (isPart(el)) return void toast.info("Delete pages and popups from the Pages panel");
      const next = [el.nextElementSibling, el.previousElementSibling].find(
        (n): n is HTMLElement => isElement(n) && isPickable(n),
      );
      el.remove();
      select(next ?? (el.parentElement !== doc.body ? el.parentElement : null));
      commit();
    },
    shift: (el, step) => {
      if (isPart(el)) return void toast.info("Reorder pages from the Pages panel");
      let sibling = step < 0 ? el.previousElementSibling : el.nextElementSibling;
      while (sibling && !isPickable(sibling))
        sibling = step < 0 ? sibling.previousElementSibling : sibling.nextElementSibling;
      if (!sibling) return;
      if (step < 0) sibling.before(el);
      else sibling.after(el);
      select(el);
      commit();
    },
    toggleHidden: (el) => {
      el.toggleAttribute("data-storyly-hidden");
      commit();
    },
    copy: (el) => {
      if (isPart(el)) return void toast.info("Duplicate pages and popups from the Pages panel");
      clipboard.current = el.outerHTML;
      toast.success("Copied");
    },
    paste: () => {
      if (!doc || !clipboard.current) return;
      const tpl = doc.createElement("template");
      tpl.innerHTML = clipboard.current;
      const el = tpl.content.firstElementChild;
      if (el) insertHtml(cloneForInsert(el).outerHTML);
    },
    copyStyle: (el) => {
      styleClipboard.current = el.getAttribute("style") ?? "";
      toast.success("Style copied");
    },
    pasteStyle: (el) => {
      if (styleClipboard.current === null) return;
      if (styleClipboard.current) el.setAttribute("style", styleClipboard.current);
      else el.removeAttribute("style");
      commit();
    },
    canPaste: !!clipboard.current,
    canPasteStyle: styleClipboard.current !== null,
    uploadImage: async (file) => {
      try {
        return await uploadFile(file);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Upload failed");
        return null;
      }
    },
  };

  // ---------- Save / publish ----------

  const save = () =>
    new Promise<boolean>((resolve) => {
      if (!doc) return resolve(false);
      const html = serialize(doc);
      startSaving(async () => {
        const result = await (pageId ? saveMyPageDesign(pageId, html) : saveTemplateDesign(template.id, html));
        if (result?.ok) {
          savedHtml.current = html;
          const changed = serialize(doc) !== html;
          setDirty(changed);
          if (!changed) forgetUnsaved(workId);
          toast.success(result.message);
        } else toast.error(result?.message ?? "Could not save");
        resolve(!!result?.ok);
      });
    });

  const togglePublished = () =>
    startPublishing(async () => {
      if (dirty && !(await save())) return;
      await setPublished(template.id, !published);
      setPublishedState(!published);
      toast.success(published ? "Template hidden from users" : "Template published");
    });

  const openPreview = () => {
    if (!doc) return;
    stopPicking();
    setPreview(serialize(doc));
  };
  const zoomTo = (next: number) => setZoom(Math.round(Math.min(2, Math.max(0.2, next)) * 100) / 100);
  const zoomStep = (step: -1 | 1) => zoomTo(scale.current * (step > 0 ? 1.2 : 1 / 1.2));

  // ---------- Keyboard ----------

  const onKey = (e: KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (frozen) {
      if (mod && (key === "s" || key === "k")) e.preventDefault();
      return;
    }
    if (mod && key === "s") {
      e.preventDefault();
      if (!saving) void save();
      return;
    }
    if (mod && key === "k") {
      e.preventDefault();
      if (!leaving) setSearching(true);
      return;
    }
    // A dialog on top has its own keys
    if (leaving || shortcutsOpen) return;
    const run = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    // These never clash with typing, so they also work from a text box
    if (mod && e.key === "\\") return run(() => setFocus((v) => !v));
    if (mod && key === "0") return run(() => setZoom("fit"));
    if (mod && (key === "+" || key === "=")) return run(() => zoomStep(1));
    if (mod && key === "-") return run(() => zoomStep(-1));
    const target = e.target as HTMLElement | null;
    if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
    if (preview) return;

    if (key === "escape" && onPicked.current) return run(stopPicking);
    if (key === "t" && !mod && !e.altKey) return run(() => setTimeline((v) => !v));
    if (key === "?") return run(() => setShortcutsOpen(true));
    if (mod && key === "z") return run(() => travel(e.shiftKey ? 1 : -1));
    if (mod && key === "y") return run(() => travel(1));
    if (key === "escape" && view.popup && !selected) return run(() => setView({ popup: null }));
    if (key === "escape")
      return run(() =>
        select(selected?.parentElement && selected.parentElement !== doc?.body ? selected.parentElement : null),
      );
    if (!selected) return;
    if (key === "delete" || key === "backspace") return run(() => api.remove(selected));
    if (mod && key === "d") return run(() => api.duplicate(selected));
    if (mod && e.altKey && key === "c") return run(() => api.copyStyle(selected));
    if (mod && e.altKey && key === "v") return run(() => api.pasteStyle(selected));
    if (mod && key === "c") return run(() => api.copy(selected));
    if (mod && key === "v" && clipboard.current) return run(() => api.paste());
    if (e.altKey && key === "arrowup") return run(() => api.shift(selected, -1));
    if (e.altKey && key === "arrowdown") return run(() => api.shift(selected, 1));
    const nudge = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key];
    if (nudge && !mod && !e.altKey && !isPart(selected))
      return run(() => {
        const by = e.shiftKey ? 10 : 1;
        const from = readMove(selected);
        writeStyle(
          selected,
          "translate",
          moveValue(from.x + nudge[0] * by, from.y + nudge[1] * by),
          device === "mobile",
        );
        commit("nudge");
      });
  };

  const onKeyRef = useRef(onKey);
  onKeyRef.current = onKey;
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKeyRef.current(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const canUndo = history.current.index > 0;
  const canRedo = history.current.index < history.current.stack.length - 1;
  const pages = doc ? listPages(doc) : [];
  const popups = doc ? listPopups(doc) : [];

  /** Everything the Ctrl+K search can find. */
  function commands(): Command[] {
    if (!doc) return [];
    const list: Command[] = [
      { id: "save", group: "Do", label: "Save", icon: Save, keys: "Ctrl S", run: () => !saving && void save() },
      { id: "preview", group: "Do", label: "Preview", icon: Eye, run: openPreview },
      { id: "undo", group: "Do", label: "Undo", icon: Undo2, keys: "Ctrl Z", run: () => travel(-1) },
      { id: "redo", group: "Do", label: "Redo", icon: Redo2, keys: "Ctrl Shift Z", run: () => travel(1) },
      { id: "timeline", group: "Do", label: "Animation timeline", icon: Film, keys: "T", run: () => setTimeline(true) },
      {
        id: "outlines",
        group: "Do",
        label: outlines ? "Hide outlines" : "Show outlines",
        icon: SquareDashed,
        run: () => setOutlines((v) => !v),
      },
      {
        id: "focus",
        group: "Do",
        label: focus ? "Show the panels" : "Hide the panels",
        icon: Maximize2,
        keys: "Ctrl \\",
        run: () => setFocus((v) => !v),
      },
      {
        id: "keys",
        group: "Do",
        label: "Keyboard shortcuts",
        icon: Keyboard,
        keys: "?",
        run: () => setShortcutsOpen(true),
      },
      ...(Object.keys(DEVICES) as Device[]).map((d) => ({
        id: `device-${d}`,
        group: "Do",
        label: `${DEVICES[d].label} size`,
        icon: DEVICE_ICONS[d],
        run: () => setDevice(d),
      })),
      ...panels.map((p) => ({
        id: `panel-${p.id}`,
        group: "Open",
        label: p.label,
        icon: p.icon,
        run: () => {
          setFocus(false);
          setPanel(p.id);
        },
      })),
      ...(pages.length > 1 ? pages : []).map((p) => ({
        id: `page-${p.id}`,
        group: "Go to",
        label: p.name,
        icon: Files,
        run: () => setView({ page: p.id }),
      })),
      ...popups.map((p) => ({
        id: `popup-${p.id}`,
        group: "Go to",
        label: `Popup: ${p.name}`,
        icon: Files,
        run: () => setView({ popup: p.id }),
      })),
    ];
    const shown = viewRoot ?? doc.body;
    const places = new Set<HTMLElement>([
      ...Array.from(shown.querySelectorAll<HTMLElement>(`[${FEATURE_ATTR}]`)),
      ...scrollTargets(shown),
    ]);
    [...places]
      .filter((el) => !el.closest("[data-storyly-hidden]"))
      .forEach((el, i) =>
        list.push({
          id: `place-${i}`,
          group: "Go to",
          label: el.getAttribute(FEATURE_ATTR) ?? elementName(el),
          icon: Layers,
          run: () => select(el, { scroll: true }),
        }),
      );
    for (const block of BLOCKS)
      list.push({
        id: `block-${block.id}`,
        group: "Add",
        label: block.label,
        icon: BLOCK_ICONS[block.id] ?? Plus,
        run: () =>
          block.id === "music" ? api.openMusic() : insertHtml(block.html, undefined, { countdown: block.countdown }),
      });
    return list;
  }

  return (
    <EditorContext.Provider value={api}>
      <div data-editor-theme="dark" className="fixed inset-0 flex flex-col overflow-clip bg-zinc-950 text-zinc-900">
        {frozen && <div data-frozen className="absolute inset-0 z-40 bg-zinc-950/60" aria-hidden />}
        {/* Top bar */}
        <header inert={frozen} className="flex h-14 shrink-0 items-center gap-3 px-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <IconButton
              label={pageId ? "Back to My pages" : "Back to templates"}
              onClick={() => (dirty ? setLeaving(true) : router.push(home))}
            >
              <ArrowLeft size={16} />
            </IconButton>
            <LogoMark inverted className="size-7" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{template.name}</p>
              <p className="truncate text-[11px] text-zinc-500">
                {saving ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
                {" · "}
                {pageId ? "Live page" : published ? "Published" : "Draft"}
              </p>
            </div>
            {/* Page switcher (when the template has pages) */}
            {pages.length > 1 && (
              <Dropdown
                size="sm"
                label="Page shown in the canvas"
                value={view.popup ? `popup:${view.popup}` : (view.page ?? pages[0].id)}
                onChange={(value) => setView(value.startsWith("popup:") ? { popup: value.slice(6) } : { page: value })}
                options={[
                  ...pages.map((p) => ({ value: p.id, label: p.name, hint: "Page" })),
                  ...popups.map((p) => ({ value: `popup:${p.id}`, label: p.name, hint: "Popup" })),
                ]}
                className="ml-2 hidden w-40 xl:flex"
              />
            )}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1">
            {(Object.keys(DEVICES) as Device[]).map((d) => {
              const Icon = DEVICE_ICONS[d];
              return (
                <button
                  key={d}
                  type="button"
                  title={`${DEVICES[d].label} (${DEVICES[d].width}px)`}
                  aria-label={DEVICES[d].label}
                  aria-pressed={device === d}
                  onClick={() => setDevice(d)}
                  className={cn(
                    "flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900",
                    device === d && "bg-zinc-200 text-zinc-900",
                  )}
                >
                  <Icon size={14} aria-hidden />
                  <span className="hidden 2xl:inline">{DEVICES[d].label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setSearching(true)}
            disabled={!doc}
            aria-label="Search everything (Ctrl+K)"
            className="flex h-9 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 text-xs text-zinc-500 hover:border-zinc-400 hover:text-zinc-900 disabled:opacity-50 xl:w-52"
          >
            <Search size={14} aria-hidden />
            <span className="hidden flex-1 text-left xl:inline">Search everything</span>
            <kbd className="hidden font-sans text-[11px] xl:inline">Ctrl K</kbd>
          </button>

          <div className="flex flex-1 items-center justify-end gap-1">
            <IconButton label="Undo (Ctrl+Z)" onClick={() => travel(-1)} disabled={!canUndo}>
              <Undo2 size={16} />
            </IconButton>
            <IconButton label="Redo (Ctrl+Shift+Z)" onClick={() => travel(1)} disabled={!canRedo}>
              <Redo2 size={16} />
            </IconButton>
            <IconButton label="Keyboard shortcuts (?)" onClick={() => setShortcutsOpen(true)}>
              <Keyboard size={16} />
            </IconButton>
            <IconButton label="Preview" onClick={openPreview} disabled={!doc}>
              <Eye size={16} />
            </IconButton>
            <span className="mx-1 h-6 w-px bg-zinc-200" />
            {!pageId && (
              <Button
                variant="secondary"
                size="sm"
                onClick={togglePublished}
                loading={publishing}
                loadingLabel="Updating…"
              >
                {published ? "Unpublish" : "Publish"}
              </Button>
            )}
            {/* Saves and goes back (Ctrl+S saves and stays here) */}
            <Button
              size="sm"
              title="Save and go back (Ctrl+S saves and stays)"
              onClick={async () => {
                if (dirty && !(await save())) return;
                router.push(home);
                router.refresh();
              }}
              loading={saving}
              loadingLabel="Saving…"
              disabled={!doc}
            >
              {dirty ? "Save" : "Done"}
            </Button>
          </div>
        </header>

        {recovered && (
          <div
            role="status"
            inert={frozen}
            className="mx-2 mb-2 flex items-center gap-3 rounded-xl bg-zinc-200 px-4 py-2 text-xs"
          >
            <RotateCcw size={15} className="shrink-0" aria-hidden />
            <p className="min-w-0 flex-1">
              Work from{" "}
              {new Date(recovered.at).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
              })}{" "}
              was not saved. Bringing it back replaces what is on the canvas; you can undo that.
            </p>
            <button
              type="button"
              onClick={() => {
                setRecovered(null);
                // New edits are kept separately
                if (!dirty) forgetUnsaved(workId);
              }}
              className="h-8 shrink-0 rounded-lg px-3 font-medium text-zinc-600 hover:text-zinc-900"
            >
              Throw away
            </button>
            <button
              type="button"
              onClick={recover}
              className="h-8 shrink-0 rounded-lg bg-zinc-900 px-3 font-medium text-white hover:bg-zinc-800"
            >
              Bring it back
            </button>
          </div>
        )}

        <div className="flex min-h-0 flex-1 gap-2 px-2">
          {!focus && (
            <nav
              aria-label="Editor panels"
              inert={frozen}
              className="flex w-16 shrink-0 flex-col items-center gap-1 overflow-y-auto rounded-2xl border border-zinc-200 bg-white py-2"
            >
              {panels.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={panel === id}
                  onClick={() => setPanel(panel === id ? null : id)}
                  className={cn(
                    "flex w-13 shrink-0 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900",
                    panel === id && "bg-zinc-900 text-white hover:bg-zinc-900 hover:text-white",
                  )}
                >
                  <Icon size={18} aria-hidden />
                  {label}
                </button>
              ))}
            </nav>
          )}

          {panel && !focus && (
            <SidePanel
              id="left"
              side="left"
              label={PANELS.find((p) => p.id === panel)!.label}
              initial={288}
              raised={frozen}
            >
              <div
                inert={frozen}
                className="sticky top-0 z-10 flex h-11 items-center justify-between border-b border-zinc-100 bg-white pr-2 pl-4"
              >
                <h2 className="text-sm font-semibold">{PANELS.find((p) => p.id === panel)!.label}</h2>
                <IconButton label="Close panel" onClick={() => setPanel(null)} className="size-7">
                  <X size={14} />
                </IconButton>
              </div>
              {panel === "pages" && <PagesPanel />}
              {panel === "layers" && <LayersPanel />}
              {panel === "insert" && <InsertPanel />}
              {panel === "features" && <FeaturesPanel />}
              {panel === "music" && <MusicPanel />}
              {panel === "theme" && <ThemePanel />}
              {panel === "history" && (
                <HistoryPanel steps={history.current.stack} current={history.current.index} onGo={goTo} />
              )}
              {panel === "details" && page && <PageDetailsPanel page={page} />}
              {panel === "settings" && <SettingsPanel template={template} />}
            </SidePanel>
          )}

          <main inert={frozen} className="relative flex min-w-0 flex-1 flex-col gap-2">
            {picking && (
              <div
                role="status"
                className="absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full bg-zinc-900 py-1.5 pr-1.5 pl-4 text-xs font-medium whitespace-nowrap text-white shadow-xl"
              >
                Click something on the page
                <button type="button" onClick={stopPicking} className="h-7 rounded-full bg-zinc-200 px-3 text-zinc-900">
                  Cancel
                </button>
              </div>
            )}
            <EditorCanvas
              html={openedDocument}
              zoom={zoom}
              onReady={onReady}
              onKey={onKey}
              onTextEdited={() => commit()}
              onZoom={zoomTo}
              onScale={(next) => {
                scale.current = next;
              }}
              onDropBlock={(id, el, position) => {
                const block = BLOCKS.find((b) => b.id === id);
                if (block) insertHtml(block.html, { el, position }, { countdown: block.countdown });
              }}
            />
            {timeline && (
              <div className="shrink-0 overflow-hidden rounded-2xl border border-zinc-200">
                <Timeline onClose={() => setTimeline(false)} />
              </div>
            )}
          </main>

          {!focus && (
            <div inert={frozen} className="contents">
              <SidePanel id="right" side="right" label="Inspector" initial={320}>
                <Inspector />
              </SidePanel>
            </div>
          )}
        </div>

        <div inert={frozen} className="contents">
          <StatusBar
            zoom={zoom}
            onZoom={setZoom}
            onZoomStep={zoomStep}
            outlines={outlines}
            onOutlines={() => setOutlines((v) => !v)}
            timeline={timeline}
            onTimeline={() => setTimeline((v) => !v)}
            focus={focus}
            onFocus={() => setFocus((v) => !v)}
          />
        </div>
      </div>

      {preview && <FullPreview html={preview} device={device} icons={DEVICE_ICONS} onClose={() => setPreview(null)} />}
      {searching && <CommandPalette commands={commands()} onClose={() => setSearching(false)} />}
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ConfirmDialog
        open={leaving}
        title="Leave without saving?"
        message="Your latest changes to this template have not been saved."
        confirmLabel="Leave"
        onCancel={() => setLeaving(false)}
        onConfirm={() => {
          forgetUnsaved(workId);
          router.push(home);
        }}
      />
    </EditorContext.Provider>
  );
}
