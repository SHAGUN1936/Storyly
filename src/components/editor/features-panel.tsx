"use client";

// The page's features in one place: switch each part on or off, and change its settings
// (song, fonts, cake flavour, scratch card shapes…).
//   data-storyly-feature="Cake"   a part that can be switched off (it is hidden, not deleted)
//   data-storyly-input            a setting; its value is the element's text

import { SettingInput } from "@/components/app/setting-input";
import { FEATURE_ATTR, GROUP_ATTR, INPUT_ATTR, slotOf } from "@/lib/site-template";
import { PanelSection, Toggle } from "./controls";
import { useEditor } from "./editor-context";

const GROUPS = `[${FEATURE_ATTR}],[${GROUP_ATTR}]`;

export function FeaturesPanel() {
  const { doc, select, toggleHidden, commit } = useEditor();
  const groups = doc ? Array.from(doc.querySelectorAll<HTMLElement>(GROUPS)) : [];

  if (!groups.length) {
    return (
      <p className="p-4 text-sm leading-6 text-zinc-500">
        This page has no ready-made features. Use Layers to hide parts and Insert to add new ones.
      </p>
    );
  }

  return groups.map((group, i) => {
    const name = group.getAttribute(FEATURE_ATTR);
    const settings = Array.from(group.querySelectorAll<HTMLElement>(`[${INPUT_ATTR}]`)).filter(
      // The song has its own panel
      (el) => el.closest(GROUPS) === group && el.getAttribute(INPUT_ATTR) !== "song",
    );
    const on = !group.hasAttribute("data-storyly-hidden");
    return (
      <PanelSection key={`${i}-${name}`} title={name ?? group.getAttribute(GROUP_ATTR) ?? ""}>
        {name && (
          <>
            <Toggle label="Show on the page" checked={on} onChange={() => toggleHidden(group)} />
            {on && (
              <button
                type="button"
                onClick={() => select(group, { scroll: true })}
                className="text-xs font-medium text-zinc-600 underline underline-offset-2 hover:text-zinc-900"
              >
                Find it on the page
              </button>
            )}
          </>
        )}
        {on &&
          settings.map((el) => {
            const slot = slotOf(el);
            return (
              slot && (
                <div key={slot.id} className="space-y-1.5">
                  <p className="text-xs font-medium text-zinc-600">{slot.label}</p>
                  <SettingInput
                    slot={slot}
                    value={el.textContent?.trim() ?? ""}
                    onChange={(value) => {
                      el.textContent = value;
                      commit(`setting-${slot.id}`);
                    }}
                  />
                </div>
              )
            );
          })}
      </PanelSection>
    );
  });
}
