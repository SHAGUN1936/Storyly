"use client";

// The whole page's look: its theme colours (one change updates them everywhere), quick palettes and custom CSS.

import { useState } from "react";
import {
  colorLabel,
  customCss,
  saveCustomCss,
  saveThemeColors,
  shiftTheme,
  themeColors,
  type ThemeColor,
} from "@/lib/editor/theme";
import { Button } from "@/components/ui/button";
import { ColorInput, PanelSection } from "./controls";
import { useEditor } from "./editor-context";

const SHIFTS = [0, 30, 60, 120, 165, 210, 250, 300];

export function ThemePanel() {
  const { doc, commit } = useEditor();
  if (!doc) return null;
  const colors = themeColors(doc);
  const changed = colors.some((c) => c.value !== c.original);

  const save = (next: ThemeColor[], key?: string) => {
    saveThemeColors(doc, next);
    commit(key);
  };

  return (
    <>
      {colors.length > 0 && (
        <>
          <PanelSection title="Palettes">
            <p className="text-xs leading-5 text-zinc-500">
              The whole page in another mood. The first is the original.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SHIFTS.map((degrees) => {
                const shifted = shiftTheme(colors, degrees);
                const active = shifted.every((c, i) => c.value === colors[i].value);
                return (
                  <button
                    key={degrees}
                    type="button"
                    aria-pressed={active}
                    aria-label={degrees ? `Palette ${SHIFTS.indexOf(degrees)}` : "Original colours"}
                    onClick={() => save(shifted)}
                    className={`flex h-10 overflow-hidden rounded-lg border-2 ${active ? "border-zinc-900" : "border-zinc-200 hover:border-zinc-400"}`}
                  >
                    {shifted.slice(0, 6).map((c) => (
                      <span key={c.name} className="flex-1" style={{ background: c.value }} />
                    ))}
                  </button>
                );
              })}
            </div>
          </PanelSection>
          <PanelSection title="Colours">
            {colors.map((color) => (
              <div key={color.name} className="space-y-1">
                <p className="text-xs text-zinc-500">{colorLabel(color.name)}</p>
                <ColorInput
                  label={colorLabel(color.name)}
                  value={color.value}
                  onChange={(value) =>
                    save(
                      // Clearing a theme colour puts the original back
                      colors.map((c) => (c.name === color.name ? { ...c, value: value || c.original } : c)),
                      `theme:${color.name}`,
                    )
                  }
                />
              </div>
            ))}
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              disabled={!changed}
              onClick={() => save(shiftTheme(colors, 0))}
            >
              Back to the original colours
            </Button>
          </PanelSection>
        </>
      )}
      <PanelSection title="Custom CSS" defaultOpen={!colors.length}>
        <CustomCss
          key={customCss(doc)}
          value={customCss(doc)}
          onSave={(css) => {
            saveCustomCss(doc, css);
            commit("css");
          }}
        />
      </PanelSection>
    </>
  );
}

function CustomCss({ value, onSave }: { value: string; onSave: (css: string) => void }) {
  const [draft, setDraft] = useState(value);
  return (
    <>
      <textarea
        rows={9}
        value={draft}
        spellCheck={false}
        aria-label="Custom CSS"
        placeholder={"h2 {\n  letter-spacing: 0.02em;\n}"}
        onChange={(e) => setDraft(e.target.value)}
        className="block w-full resize-y rounded-md border border-zinc-200 bg-white p-2 font-mono text-[11px] leading-4 text-zinc-900 outline-hidden focus:border-zinc-900"
      />
      <Button size="sm" className="w-full" disabled={draft === value} onClick={() => onSave(draft)}>
        Apply CSS
      </Button>
    </>
  );
}
