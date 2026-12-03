"use client";

// Pages panel: how the pages follow each other, and the settings of one page.

import { Check, ImagePlus } from "lucide-react";
import { useState } from "react";
import { Dropdown } from "@/components/ui/dropdown";
import { ensurePages } from "@/lib/editor/pages";
import { ensureRuntimeStyle } from "@/lib/editor/runtime";
import {
  DEFAULT_SECONDS,
  isTimed,
  MODE_ATTR,
  PAGE_MODES,
  PAGE_TRANSITIONS,
  SECONDS_ATTR,
  TRANSITION_ATTR,
} from "@/lib/editor/story";
import { cn } from "@/lib/utils";
import { Row, TextInput } from "./controls";
import { useEditor } from "./editor-context";

export function StoryModePicker() {
  const { doc, commit } = useEditor();
  if (!doc) return null;
  const mode = doc.body.getAttribute(MODE_ATTR) ?? "";

  return (
    <>
      <div role="radiogroup" aria-label="How the pages move" className="grid gap-1">
        {PAGE_MODES.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={mode === option.value}
            onClick={() => {
              if (option.value) {
                ensurePages(doc);
                doc.body.setAttribute(MODE_ATTR, option.value);
              } else doc.body.removeAttribute(MODE_ATTR);
              ensureRuntimeStyle(doc);
              commit("mode");
            }}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left",
              mode === option.value ? "border-zinc-900 bg-zinc-100" : "border-zinc-200 hover:border-zinc-400",
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-medium text-zinc-900">{option.label}</span>
              <span className="block text-[10px] leading-3.5 text-zinc-500">{option.hint}</span>
            </span>
            <Check size={14} className={cn("shrink-0", mode !== option.value && "invisible")} aria-hidden />
          </button>
        ))}
      </div>
      <p className="text-[11px] leading-4 text-zinc-400">Press Preview (the eye) to try it. The canvas stays still.</p>
    </>
  );
}

const BACKGROUNDS = [
  { label: "Same as the template", value: "" },
  { label: "Blush", value: "linear-gradient(160deg,#fff1f4,#ffd9e4)" },
  { label: "Peach", value: "linear-gradient(160deg,#fff4e8,#ffd6bd)" },
  { label: "Lavender", value: "linear-gradient(160deg,#f4efff,#d9ccff)" },
  { label: "Sky", value: "linear-gradient(160deg,#eef8ff,#c7e4ff)" },
  { label: "Mint", value: "linear-gradient(160deg,#effcf5,#c4efd9)" },
  { label: "Cream", value: "#fbf5e9" },
  { label: "Night", value: "radial-gradient(120% 90% at 50% 0%,#33264d,#0d0a17)" },
  { label: "Wine", value: "linear-gradient(170deg,#5b1730,#22070f)" },
  { label: "Black", value: "#0b0b0d" },
];
const DARK = new Set(["Night", "Wine", "Black"]);

export function PageSetup({ page }: { page: HTMLElement }) {
  const { doc, commit, uploadImage } = useEditor();
  const [uploading, setUploading] = useState(false);
  if (!doc) return null;
  const mode = doc.body.getAttribute(MODE_ATTR) ?? "";
  const background = page.style.background;

  const attr = (name: string, value: string) => {
    if (value) page.setAttribute(name, value);
    else page.removeAttribute(name);
    commit(name);
  };
  /** A background, with text that can be read on it. */
  const paint = (value: string, ink: string) => {
    page.style.background = value;
    page.style.color = ink;
    if (!page.getAttribute("style")) page.removeAttribute("style");
    commit("page-background");
  };

  return (
    <>
      {isTimed(mode) && (
        <Row label="Seconds">
          <TextInput
            title="How long this page stays"
            value={page.getAttribute(SECONDS_ATTR) ?? ""}
            placeholder={String(DEFAULT_SECONDS)}
            onCommit={(value) => {
              const seconds = Math.min(120, Math.max(0, Math.round(parseFloat(value) || 0)));
              attr(SECONDS_ATTR, seconds ? String(seconds) : "");
            }}
          />
        </Row>
      )}
      {mode !== "scroll" && (
        <Row label="Arrives with">
          <Dropdown
            size="sm"
            label="How this page arrives"
            value={page.getAttribute(TRANSITION_ATTR) ?? ""}
            options={PAGE_TRANSITIONS}
            onChange={(value) => attr(TRANSITION_ATTR, value)}
          />
        </Row>
      )}
      <p className="text-xs text-zinc-500">Background</p>
      <div className="grid grid-cols-5 gap-1.5">
        {BACKGROUNDS.map((b) => (
          <button
            key={b.label}
            type="button"
            title={b.label}
            aria-label={b.label}
            onClick={() => paint(b.value, !b.value ? "" : DARK.has(b.label) ? "#fdf4f6" : "#33222a")}
            style={{ background: b.value || undefined }}
            className="h-9 rounded-md border border-zinc-300 text-[10px] text-zinc-500 hover:border-zinc-900"
          >
            {b.value ? "" : "Auto"}
          </button>
        ))}
      </div>
      <label className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900">
        <ImagePlus size={14} aria-hidden /> {uploading ? "Uploading…" : "Use a photo behind"}
        <input
          type="file"
          accept="image/*"
          disabled={uploading}
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setUploading(true);
            const url = await uploadImage(file);
            setUploading(false);
            // A dark veil keeps the words readable
            if (url && /^https:[^"()\s]+$/.test(url))
              paint(`linear-gradient(rgba(15,8,12,.45),rgba(15,8,12,.6)), url("${url}") center / cover`, "#fff");
          }}
        />
      </label>
      {background && <p className="text-[11px] leading-4 text-zinc-400">Choose “Auto” to remove this background.</p>}
    </>
  );
}
