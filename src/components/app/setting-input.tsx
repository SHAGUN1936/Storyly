"use client";

// The control for a page setting: a song, a font, a date or a choice (see `input` in lib/site-template).
// Used in the simple editor, and in the advanced one's Features panel.

import { useEffect } from "react";
import { SongPicker } from "@/components/app/song-picker";
import { DatePicker } from "@/components/ui/date-picker";
import { Dropdown } from "@/components/ui/dropdown";
import { fontStylesheet, isPageFont, PAGE_FONTS } from "@/lib/fonts";
import { formatEventDate, readFormattedDate, today } from "@/lib/page-rules";
import type { Slot } from "@/lib/site-template";

type Props = { slot: Slot; value: string; onChange: (value: string) => void };

export function SettingInput({ slot, value, onChange }: Props) {
  if (slot.input === "song") return <SongPicker value={value} onChange={onChange} />;
  if (slot.input === "date") {
    // Shown on the page as it is saved ("5 December 2003"). Dates so far are birth dates, so none in the future.
    return (
      <DatePicker
        label={slot.label}
        value={readFormattedDate(value)}
        max={today()}
        onChange={(date) => onChange(formatEventDate(date))}
      />
    );
  }
  if (slot.input === "font") return <FontPicker label={slot.label} value={value} onChange={onChange} />;
  return <Dropdown label={slot.label} value={value} options={slot.options ?? []} onChange={onChange} />;
}

/** Loads a font into this page, once, to show samples in it. */
function loadFont(name: string) {
  if (!isPageFont(name) || document.querySelector(`link[data-page-font="${name}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = fontStylesheet(name);
  link.dataset.pageFont = name;
  document.head.appendChild(link);
}

function FontPicker({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  useEffect(() => loadFont(value), [value]);

  return (
    <div className="space-y-2">
      <Dropdown
        label={label}
        value={value}
        onChange={onChange}
        onOpen={() => PAGE_FONTS.forEach((f) => loadFont(f.name))}
        options={PAGE_FONTS.map((f) => ({
          value: f.name,
          label: f.name,
          hint: f.hindi ? "हिंदी" : undefined,
          style: { fontFamily: `"${f.name}"` },
        }))}
      />
      <p className="truncate text-2xl text-zinc-900" style={{ fontFamily: `"${value}"` }} aria-hidden>
        Happy Birthday जन्मदिन
      </p>
    </div>
  );
}
