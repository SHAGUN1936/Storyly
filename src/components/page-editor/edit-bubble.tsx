"use client";

// What appears next to the thing that was pressed in the simple editor: just the controls for that one thing.

import {
  AArrowDown,
  AArrowUp,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  Copy,
  EyeOff,
  ImagePlus,
  Link2,
  Lock,
  MoreHorizontal,
  Palette,
  Trash2,
  Type,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SettingInput } from "@/components/app/setting-input";
import { SongPicker, type SongStep } from "@/components/app/song-picker";
import { Dropdown } from "@/components/ui/dropdown";
import { Input, Textarea } from "@/components/ui/form-controls";
import { Spinner } from "@/components/ui/loader";
import { mapEmbedUrl, toEmbedUrl } from "@/lib/editor/blocks";
import { setStyle } from "@/lib/editor/dom";
import {
  cleanLink,
  featureOf,
  fontSettingOf,
  readText,
  setText,
  showFonts,
  takesVideo,
  type Scope,
  type Target,
} from "@/lib/editor/inline";
import { ensureFont, FONTS } from "@/lib/editor/runtime";
import { themeColors } from "@/lib/editor/theme";
import { MUSIC_ATTR, VIDEO_SRC_ATTR } from "@/lib/site-template";
import { cn } from "@/lib/utils";

export type BubbleActions = {
  /** Records a change. Changes with the same key in quick succession are one undo step. */
  changed: (key?: string) => void;
  close: () => void;
  upload: (file: File) => void;
  duplicate: () => void;
  remove: () => void;
  hide: (el: HTMLElement) => void;
  /** Whether a song is being changed, so that closing would lose it. */
  songStep: SongStep;
  onSongStep: (step: SongStep) => void;
};

type Props = BubbleActions & {
  target: Target;
  scope: Scope;
  /** Upload progress (0 to 100), or null. */
  uploading: number | null;
  /** Goes up whenever the page moves or changes, so the bubble follows. */
  tick: number;
};

const GAP = 12;

export function EditBubble(props: Props) {
  const { target, tick } = props;
  const box = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);

  // Above the thing that was pressed, or below it, always inside the part of the screen that can be seen
  // (on a phone that is the part above the keyboard)
  useLayoutEffect(() => {
    const bubble = box.current;
    if (!bubble) return;
    const update = () => {
      const view = window.visualViewport;
      const seen = { top: view?.offsetTop ?? 0, height: view?.height ?? innerHeight };
      bubble.style.maxHeight = `${seen.height - 16}px`;
      const el = target.el.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = bubble;
      const [low, high] = [seen.top + 8, seen.top + seen.height - height - 8];
      const [above, below] = [el.top - height - GAP, el.bottom + GAP];
      const top = above >= low ? above : below <= high ? below : Math.max(low, Math.min(high, above));
      const left = Math.max(8, Math.min(innerWidth - width - 8, el.left + el.width / 2 - width / 2));
      setPlace((p) => (p && Math.abs(p.top - top) < 1 && Math.abs(p.left - left) < 1 ? p : { left, top }));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bubble);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [target, tick]);

  // The song has a popup of its own: the rest of the editor is frozen behind it (see InlineEditor)
  const song = target.kind === "song";
  const placed = !!place;
  useEffect(() => {
    if (song && placed) box.current?.focus({ preventScroll: true });
  }, [song, placed]);

  return (
    <div
      ref={box}
      data-bubble
      role={song ? "dialog" : "group"}
      aria-modal={song || undefined}
      tabIndex={song ? -1 : undefined}
      aria-label={target.slot?.label ?? "Edit"}
      className={cn(
        "absolute max-w-[calc(100vw-16px)] overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white text-zinc-900 shadow-[0_18px_50px_-12px_rgba(0,0,0,.45)] outline-hidden",
        song ? "z-40 w-96" : "z-10 w-max",
        !place && "invisible",
      )}
      style={place ?? { left: 0, top: 0 }}
    >
      {target.kind === "text" && <TextControls {...props} />}
      {target.kind === "media" && <MediaControls {...props} />}
      {target.kind === "song" && <SongControls {...props} />}
      {target.kind === "setting" && <SettingControls {...props} />}
      {target.kind === "embed" && <EmbedControls {...props} />}
      {target.kind === "box" && (
        <div className="p-1.5">
          <MoreControls {...props} />
        </div>
      )}
      {target.kind === "name" && (
        <p className="flex max-w-72 gap-2 p-3 text-sm leading-5 text-zinc-600">
          <Lock size={15} className="mt-0.5 shrink-0" aria-hidden />
          The name is filled in for each page and can&apos;t be changed here.
        </p>
      )}
    </div>
  );
}

function Tool({
  label,
  active,
  children,
  onClick,
}: {
  label: string;
  active?: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      // Keeps the cursor (and the phone's keyboard) in the text being typed
      onPointerDown={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors",
        active ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950",
      )}
    >
      {children}
    </button>
  );
}

/** `small`: only its sign on phones, where it shares a full row. */
const Done = ({ onClick, small }: { onClick: () => void; small?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    className="ml-auto flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 text-sm font-semibold text-white hover:bg-zinc-800"
  >
    <Check size={16} aria-hidden /> <span className={cn(small && "max-sm:sr-only")}>Done</span>
  </button>
);

// ---------- Text, buttons and links ----------

const SIZES = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6, 1.8, 2];
const ALIGN = [
  { value: "left", icon: AlignLeft },
  { value: "center", icon: AlignCenter },
  { value: "right", icon: AlignRight },
] as const;

function TextControls(props: Props) {
  const { target, scope, changed, close } = props;
  const { el, slot } = target;
  const [open, setOpen] = useState<"" | "colour" | "font" | "link" | "more">("");
  const toggle = (name: typeof open) => setOpen((now) => (now === name ? "" : name));
  const all = scope === "all";
  const style = el.ownerDocument.defaultView!.getComputedStyle(el);
  const font = fontSettingOf(el);
  const isLink = el.tagName === "A";
  // Browsers don't let people type inside a button properly, so its words are typed here
  const typedHere = el.tagName === "BUTTON";

  // "zoom" keeps sizes that depend on the screen: 10% larger is 10% larger on phones and laptops
  const size = Number(el.style.getPropertyValue("zoom")) || 1;
  const resize = (step: -1 | 1) => {
    const next = step > 0 ? SIZES.find((s) => s > size + 0.01) : SIZES.findLast((s) => s < size - 0.01);
    if (!next) return;
    setStyle(el, "zoom", next === 1 ? "" : String(next));
    changed("style:zoom");
  };
  const bold = Number(style.fontWeight) >= 600;
  const align = ALIGN.find((a) => a.value === style.textAlign) ?? (style.textAlign === "end" ? ALIGN[2] : ALIGN[0]);

  return (
    <div className="w-max max-w-full">
      {(slot || typedHere) && (
        <p className="max-w-80 truncate px-3.5 pt-2.5 text-xs font-medium text-zinc-500">{slot?.label ?? "Button"}</p>
      )}
      {typedHere && <TypedHere el={el} changed={changed} />}
      <div className="flex max-w-full flex-wrap items-center gap-0.5 p-1.5">
        {all && (
          <>
            <Tool label="Smaller" onClick={() => resize(-1)}>
              <AArrowDown size={19} aria-hidden />
            </Tool>
            <Tool label="Larger" onClick={() => resize(1)}>
              <AArrowUp size={19} aria-hidden />
            </Tool>
            <Tool
              label="Bold"
              active={bold}
              onClick={() => {
                setStyle(el, "font-weight", bold ? "400" : "700");
                changed();
              }}
            >
              <Bold size={17} aria-hidden />
            </Tool>
            <Tool
              label="Alignment"
              onClick={() => {
                setStyle(el, "text-align", ALIGN[(ALIGN.indexOf(align) + 1) % ALIGN.length].value);
                changed();
              }}
            >
              <align.icon size={18} aria-hidden />
            </Tool>
            <Tool label="Colour" active={open === "colour"} onClick={() => toggle("colour")}>
              <Palette size={18} aria-hidden />
            </Tool>
          </>
        )}
        {(font || all) && (
          <Tool label="Font" active={open === "font"} onClick={() => toggle("font")}>
            <Type size={18} aria-hidden />
          </Tool>
        )}
        {all && isLink && (
          <Tool label="Link" active={open === "link"} onClick={() => toggle("link")}>
            <Link2 size={18} aria-hidden />
          </Tool>
        )}
        {all && (
          <Tool label="More" active={open === "more"} onClick={() => toggle("more")}>
            <MoreHorizontal size={19} aria-hidden />
          </Tool>
        )}
        <Done onClick={close} small={all} />
      </div>
      {open && (
        // As wide as the row above, never wider
        <div className="w-0 min-w-full border-t border-zinc-100 p-2.5">
          {open === "colour" && <Colours el={el} changed={changed} />}
          {open === "font" &&
            (font ? (
              <SettingField target={font} changed={changed} note="Every text with this font changes with it." />
            ) : (
              <OwnFont el={el} changed={changed} />
            ))}
          {open === "link" && (
            <LinkField
              label="Opens"
              value={el.getAttribute("href") ?? ""}
              placeholder="https://…"
              check={cleanLink}
              onChange={(link) => {
                if (link) el.setAttribute("href", link);
                else el.removeAttribute("href");
                changed("link");
              }}
            />
          )}
          {open === "more" && <MoreControls {...props} />}
        </div>
      )}
    </div>
  );
}

function TypedHere({ el, changed }: { el: HTMLElement; changed: BubbleActions["changed"] }) {
  const [text, setTyped] = useState(() => readText(el));
  return (
    <div className="w-72 max-w-full px-2.5 pt-1.5">
      <Textarea
        autoFocus
        rows={2}
        aria-label="Button text"
        value={text}
        maxLength={2000}
        onChange={(e) => {
          setTyped(e.target.value);
          setText(el, e.target.value);
          changed("text");
        }}
      />
    </div>
  );
}

function Colours({ el, changed }: { el: HTMLElement; changed: BubbleActions["changed"] }) {
  const colours = [...new Set([...themeColors(el.ownerDocument).map((c) => c.value), "#ffffff", "#09090b"])].slice(
    0,
    11,
  );
  const set = (value: string) => {
    setStyle(el, "color", value);
    // Text filled with a gradient is see-through, so its own colour would not show
    const fills = el.ownerDocument.defaultView!.getComputedStyle(el).backgroundClip === "text";
    if (fills) setStyle(el, "-webkit-text-fill-color", value);
    changed("style:color");
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {colours.map((value) => (
        <button
          key={value}
          type="button"
          aria-label={`Colour ${value}`}
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => set(value)}
          className="size-8 cursor-pointer rounded-full border border-zinc-300 shadow-inner transition-transform hover:scale-110"
          style={{ background: value }}
        />
      ))}
      <label
        title="Any colour"
        className="relative size-8 cursor-pointer overflow-hidden rounded-full border border-zinc-300 bg-[conic-gradient(#ef4444,#eab308,#22c55e,#06b6d4,#3b82f6,#d946ef,#ef4444)]"
      >
        <input
          type="color"
          aria-label="Any colour"
          onChange={(e) => set(e.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}

function OwnFont({ el, changed }: { el: HTMLElement; changed: BubbleActions["changed"] }) {
  const family = el.style.fontFamily.split(",")[0].replace(/["']/g, "");
  return (
    <Dropdown
      label="Font"
      value={FONTS.some((f) => f.value === family) ? family : ""}
      options={FONTS.map((f) => ({ value: f.value, label: f.label }))}
      onChange={(value) => {
        if (value) ensureFont(el.ownerDocument, value);
        const rest = /Script|Vibes|Pacifico/.test(value) ? "cursive" : "sans-serif";
        setStyle(el, "font-family", value && `"${value}", ${rest}`);
        changed();
      }}
    />
  );
}

/** A link that is applied as it is typed, as long as it is allowed. */
function LinkField({
  label,
  value,
  placeholder,
  check,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  check: (text: string) => string | null;
  onChange: (value: string) => void;
}) {
  const [text, setTyped] = useState(value);
  const wrong = check(text) === null;
  return (
    <label className="block text-xs font-medium text-zinc-600">
      {label}
      <Input
        className="mt-1"
        value={text}
        placeholder={placeholder}
        aria-invalid={wrong}
        onChange={(e) => {
          setTyped(e.target.value);
          const allowed = check(e.target.value);
          if (allowed !== null) onChange(allowed);
        }}
      />
      {wrong && <span className="mt-1 block text-red-700">This link can&apos;t be used.</span>}
    </label>
  );
}

// ---------- Photos and videos ----------

function MediaControls(props: Props) {
  const { target, scope, uploading, upload } = props;
  const [more, setMore] = useState(false);
  const video = takesVideo(target, scope);
  const isVideo = target.el.tagName === "VIDEO" || target.el.hasAttribute(VIDEO_SRC_ATTR);
  return (
    <div className="p-1.5">
      {target.slot && (
        <p className="max-w-72 truncate px-2 pt-1 pb-1.5 text-xs font-medium text-zinc-500">
          {target.slot.label}
          {isVideo && " · video"}
        </p>
      )}
      <div className="flex items-center gap-0.5">
        <label
          className={cn(
            "flex h-10 items-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white",
            "focus-within:ring-4 focus-within:ring-zinc-900/20",
            uploading === null ? "cursor-pointer hover:bg-zinc-800" : "opacity-80",
          )}
        >
          {uploading === null ? <ImagePlus size={17} aria-hidden /> : <Spinner className="size-4" />}
          {uploading === null ? (video ? "Change photo or video" : "Change photo") : `Uploading… ${uploading}%`}
          <input
            type="file"
            accept={video ? "image/*,video/mp4,video/quicktime,video/webm" : "image/*"}
            className="sr-only"
            disabled={uploading !== null}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) upload(file);
            }}
          />
        </label>
        {scope === "all" && (
          <Tool label="More" active={more} onClick={() => setMore(!more)}>
            <MoreHorizontal size={19} aria-hidden />
          </Tool>
        )}
      </div>
      {more && (
        <div className="mt-1.5 border-t border-zinc-100 pt-1.5">
          <MoreControls {...props} />
        </div>
      )}
    </div>
  );
}

// ---------- Songs, settings and embeds ----------

function SongControls({ target, changed, close, songStep, onSongStep }: Props) {
  const doc = target.el.ownerDocument;
  // The song is kept in its setting. Without one, the music button itself keeps it
  const setting = target.slot && doc.querySelector<HTMLElement>(`[data-storyly-slot="${target.slot.id}"]`);
  const [value, setValue] = useState(() =>
    setting ? (setting.textContent ?? "").trim() : (target.el.getAttribute(MUSIC_ATTR) ?? ""),
  );
  return (
    <div className="space-y-2.5 p-2.5">
      <SongPicker
        value={value}
        onStep={onSongStep}
        onChange={(song) => {
          setValue(song);
          if (setting) setText(setting, song);
          target.el.setAttribute(MUSIC_ATTR, song);
          changed("song");
        }}
      />
      {/* Done would lose the song being changed. The picker has its own buttons to keep it or go back */}
      {!songStep && (
        <div className="flex">
          <Done onClick={close} />
        </div>
      )}
    </div>
  );
}

/** A setting's control (a font, a date, a choice). */
function SettingField({ target, changed, note }: { target: Target; changed: BubbleActions["changed"]; note?: string }) {
  const { el, slot } = target;
  const [value, setValue] = useState(() => (el.textContent ?? "").trim());
  if (!slot) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-zinc-600">{slot.label}</p>
      <SettingInput
        slot={slot}
        value={value}
        onChange={(next) => {
          setValue(next);
          setText(el, next);
          if (slot.input === "font") showFonts(el.ownerDocument);
          changed(`setting:${slot.id}`);
        }}
      />
      {note && <p className="text-xs leading-5 text-zinc-500">{note}</p>}
    </div>
  );
}

function SettingControls({ target, changed, close }: Props) {
  return (
    <div className="w-72 max-w-full space-y-3 p-3">
      <SettingField target={target} changed={changed} />
      <div className="flex">
        <Done onClick={close} />
      </div>
    </div>
  );
}

function EmbedControls(props: Props) {
  const { target, changed, close } = props;
  const map = target.el.closest<HTMLElement>("[data-storyly-map]");
  return (
    <div className="w-80 max-w-full space-y-3 p-3">
      <LinkField
        label={map ? "Place on the map" : "Video or page link"}
        value={map ? (map.getAttribute("data-storyly-map") ?? "") : (target.el.getAttribute("src") ?? "")}
        placeholder={map ? "India Gate, New Delhi" : "https://youtu.be/…"}
        // Anything can be a place; only web links can be shown in a frame
        check={map ? (text) => text.trim() || null : (text) => (/^https:\/\/\S+$/i.test(text.trim()) ? text : null)}
        onChange={(text) => {
          if (map) map.setAttribute("data-storyly-map", text);
          target.el.setAttribute("src", map ? mapEmbedUrl(text) : toEmbedUrl(text));
          changed("embed");
        }}
      />
      <div className="flex">
        <Done onClick={close} />
      </div>
      <MoreControls {...props} />
    </div>
  );
}

// ---------- Copy, hide, delete ----------

function MoreControls({ target, duplicate, remove, hide }: Props) {
  const part = featureOf(target.el);
  const isPart = part?.el === target.el;
  const items = [
    ...(isPart ? [] : [{ label: "Copy", icon: Copy, run: duplicate }]),
    ...(isPart ? [] : [{ label: "Hide", icon: EyeOff, run: () => hide(target.el) }]),
    ...(part ? [{ label: `Hide “${part.name}”`, icon: EyeOff, run: () => hide(part.el) }] : []),
    { label: isPart ? `Delete “${part.name}”` : "Delete", icon: Trash2, run: remove },
  ];
  return (
    <div className="grid">
      {items.map(({ label, icon: Icon, run }) => (
        <button
          key={label}
          type="button"
          onClick={run}
          className="flex h-10 max-w-72 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium text-zinc-800 hover:bg-zinc-100"
        >
          <Icon size={16} className="shrink-0 text-zinc-500" aria-hidden />
          <span className="truncate">{label}</span>
        </button>
      ))}
    </div>
  );
}

/** A short hint, shown once when the editor opens. */
export function EditHint() {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShown(false), 4500);
    return () => clearTimeout(timer);
  }, []);
  if (!shown) return null;
  return (
    <p
      role="status"
      className="pointer-events-none absolute top-1/2 left-1/2 z-10 w-max max-w-[86vw] -translate-x-1/2 -translate-y-1/2 animate-fade-in rounded-full bg-zinc-950/90 px-5 py-3 text-center text-sm font-medium text-white shadow-2xl"
    >
      Press anything on the page to change it
    </p>
  );
}
