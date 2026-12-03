"use client";

// Inspector sections for interactivity:
//   <ActionSection>  what happens when the element is clicked (go to a page, open a popup, call…)
//   <PartSection>    settings of a page or popup itself (name; popups can open by themselves)

import { BURSTS, POPUP_STYLES } from "@/lib/editor/runtime";
import { Crosshair, MousePointerClick } from "lucide-react";
import { elementName } from "@/lib/editor/dom";
import { listPages, listPopups, NAME_ATTR, PAGE_ATTR, POPUP_ATTR, scrollTargets } from "@/lib/editor/pages";
import { PanelSection, Row, SelectInput, Slider, TextInput, Toggle } from "./controls";
import { useEditor } from "./editor-context";

const ACTION_ATTR = "data-storyly-action";
const TARGET_ATTR = "data-storyly-target";

const ACTIONS = [
  { value: "", label: "Nothing" },
  { value: "page", label: "Go to a page" },
  { value: "popup", label: "Open a popup" },
  { value: "close", label: "Close the popup" },
  { value: "scroll", label: "Scroll to a section" },
  { value: "toggle", label: "Show or hide something" },
  { value: "animate", label: "Play an animation" },
  { value: "music", label: "Play or pause the music" },
  { value: "copy", label: "Copy some text" },
  { value: "link", label: "Open a link" },
  { value: "call", label: "Call a number" },
  { value: "email", label: "Send an email" },
  { value: "whatsapp", label: "WhatsApp message" },
];

const KEY_ATTR = "data-storyly-key";
const newId = () => `sl-${Math.random().toString(36).slice(2, 8)}`;

/** The address an action opens, so plain links (<a>) work even before the page's script runs. */
function hrefFor(action: string, target: string) {
  if (action === "link") return target;
  if (action === "call") return `tel:${target.replace(/[^+\d]/g, "")}`;
  if (action === "email") return `mailto:${target}`;
  if (action === "whatsapp") {
    const [number, message] = target.split("|");
    return `https://wa.me/${(number ?? "").replace(/\D/g, "")}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
  }
  return "#";
}

export function ActionSection({ el }: { el: HTMLElement }) {
  const { doc, commit, viewRoot, pickTarget, select } = useEditor();
  if (!doc) return null;
  const action = el.getAttribute(ACTION_ATTR) ?? "";
  const target = el.getAttribute(TARGET_ATTR) ?? "";

  const apply = (nextAction: string, nextTarget: string) => {
    if (nextAction) {
      el.setAttribute(ACTION_ATTR, nextAction);
      if (nextTarget) el.setAttribute(TARGET_ATTR, nextTarget);
      else el.removeAttribute(TARGET_ATTR);
    } else {
      el.removeAttribute(ACTION_ATTR);
      el.removeAttribute(TARGET_ATTR);
    }
    if (el.tagName === "A") {
      if (nextAction) el.setAttribute("href", hrefFor(nextAction, nextTarget));
      if (["link", "call", "email", "whatsapp"].includes(nextAction)) {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener");
      }
    }
    commit();
  };

  // "Show or hide" and "Play an animation" point at an element by its key
  const byKey = action === "toggle" || action === "animate";
  const targetEl = byKey && target ? doc.querySelector<HTMLElement>(`[${KEY_ATTR}="${CSS.escape(target)}"]`) : null;

  const pages = listPages(doc);
  const popups = listPopups(doc);
  const sections = scrollTargets(viewRoot ?? doc.body);
  const [number = "", message = ""] = action === "whatsapp" ? target.split("|") : [];

  return (
    <PanelSection title="On click">
      <Row label="Action">
        <SelectInput
          label="Action"
          value={action}
          options={ACTIONS}
          onChange={(next) => {
            // Pick a sensible first target so the action works straight away
            const first =
              next === "page" ? (pages[1]?.id ?? pages[0]?.id ?? "") : next === "popup" ? (popups[0]?.id ?? "") : "";
            apply(next, first);
          }}
        />
      </Row>

      {action === "page" &&
        (pages.length > 1 ? (
          <Row label="Page">
            <SelectInput
              label="Page"
              value={target}
              options={pages.map((p) => ({ value: p.id, label: p.name }))}
              onChange={(id) => apply("page", id)}
            />
          </Row>
        ) : (
          <Hint>Add more pages in the Pages panel first, then choose one here.</Hint>
        ))}

      {action === "popup" &&
        (popups.length ? (
          <Row label="Popup">
            <SelectInput
              label="Popup"
              value={target}
              options={popups.map((p) => ({ value: p.id, label: p.name }))}
              onChange={(id) => apply("popup", id)}
            />
          </Row>
        ) : (
          <Hint>Add a popup in the Pages panel first, then choose it here.</Hint>
        ))}

      {byKey && (
        <>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!targetEl}
              onClick={() => targetEl && select(targetEl, { scroll: true })}
              className="min-w-0 flex-1 truncate text-left text-xs font-medium text-zinc-900 underline-offset-2 enabled:hover:underline disabled:text-zinc-500"
            >
              {targetEl ? elementName(targetEl) : target ? "It is no longer on the page" : "Nothing chosen yet"}
            </button>
            <button
              type="button"
              onClick={() =>
                pickTarget((picked) => {
                  if (!picked.getAttribute(KEY_ATTR)) picked.setAttribute(KEY_ATTR, newId());
                  apply(action, picked.getAttribute(KEY_ATTR)!);
                })
              }
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 hover:border-zinc-900"
            >
              <Crosshair size={13} aria-hidden /> Choose on the page
            </button>
          </div>
          {action === "toggle" && <Hint>To start with it hidden, use the eye beside it in Layers.</Hint>}
          {action === "animate" && targetEl && !targetEl.hasAttribute("data-storyly-anim") && (
            <Hint>Now choose an animation for it: click its name above, then open Motion.</Hint>
          )}
        </>
      )}

      {action === "music" && !doc.querySelector("[data-storyly-music]") && (
        <Hint>This page has no music button yet. Add one from Insert.</Hint>
      )}

      {action === "copy" && (
        <Row label="Text">
          <TextInput value={target} onCommit={(v) => apply("copy", v)} placeholder="What to copy" />
        </Row>
      )}

      {action === "close" && <Hint>Closes whichever popup is open. Use it on a popup&apos;s buttons.</Hint>}

      {action === "scroll" && (
        <Row label="Section">
          <SelectInput
            label="Section"
            value={target}
            options={[
              { value: "", label: "Choose…" },
              ...sections.map((s, i) => ({ value: s.id || `#${i}`, label: elementName(s) })),
            ]}
            onChange={(value) => {
              const section = value.startsWith("#") ? sections[Number(value.slice(1))] : doc.getElementById(value);
              if (!section) return;
              if (!section.id) section.id = newId();
              apply("scroll", section.id);
            }}
          />
        </Row>
      )}

      {action === "link" && (
        <Row label="Link">
          <TextInput value={target} onCommit={(v) => apply("link", v)} type="url" placeholder="https://…" />
        </Row>
      )}
      {action === "call" && (
        <Row label="Phone">
          <TextInput value={target} onCommit={(v) => apply("call", v)} placeholder="+91 98765 43210" />
        </Row>
      )}
      {action === "email" && (
        <Row label="Email">
          <TextInput value={target} onCommit={(v) => apply("email", v)} placeholder="name@example.com" />
        </Row>
      )}
      {action === "whatsapp" && (
        <>
          <Row label="Number">
            <TextInput
              value={number}
              onCommit={(v) => apply("whatsapp", `${v}|${message}`)}
              placeholder="+91 98765 43210"
            />
          </Row>
          <Row label="Message">
            <TextInput
              value={message}
              onCommit={(v) => apply("whatsapp", `${number}|${v}`)}
              placeholder="Yes, I'll be there!"
            />
          </Row>
        </>
      )}

      <Row label="Burst">
        <SelectInput
          label="Burst"
          value={el.getAttribute("data-storyly-burst") ?? ""}
          options={BURSTS}
          onChange={(v) => {
            if (v) el.setAttribute("data-storyly-burst", v);
            else el.removeAttribute("data-storyly-burst");
            commit();
          }}
        />
      </Row>

      {(action || el.hasAttribute("data-storyly-burst")) && (
        <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
          <MousePointerClick size={12} aria-hidden /> Try it with Preview (eye icon in the top bar).
        </p>
      )}
    </PanelSection>
  );
}

/** Settings of an RSVP form (works when anything inside it is selected). */
export function SmartSection({ el }: { el: HTMLElement }) {
  const { commit } = useEditor();
  const form = el.closest<HTMLElement>("[data-storyly-form]");
  const set = (node: HTMLElement, attr: string) => (value: string) => {
    node.setAttribute(attr, value);
    commit();
  };

  if (form) {
    const kind = form.getAttribute("data-storyly-form") === "email" ? "email" : "whatsapp";
    return (
      <PanelSection title="RSVP form">
        <Row label="Send to">
          <SelectInput
            label="Send to"
            value={kind}
            options={[
              { value: "whatsapp", label: "My WhatsApp" },
              { value: "email", label: "My email" },
            ]}
            onChange={set(form, "data-storyly-form")}
          />
        </Row>
        <Row label={kind === "email" ? "Email" : "Number"}>
          <TextInput
            value={form.getAttribute("data-storyly-target") ?? ""}
            onCommit={set(form, "data-storyly-target")}
            placeholder={kind === "email" ? "name@example.com" : "+91 98765 43210"}
          />
        </Row>
        <Row label="Subject">
          <TextInput
            value={form.getAttribute("data-storyly-intro") ?? ""}
            onCommit={set(form, "data-storyly-intro")}
            placeholder="RSVP"
          />
        </Row>
        <Hint>
          Visitors fill it in and press send: their answers open as a ready-to-send{" "}
          {kind === "email" ? "email" : "WhatsApp message"} to you. Each field&apos;s name is its label.
        </Hint>
      </PanelSection>
    );
  }

  return null;
}

const Hint = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs leading-5 text-zinc-500">{children}</p>
);

/** Name of a page or popup; popups can also open by themselves after a delay. */
export function PartSection({ el }: { el: HTMLElement }) {
  const { commit } = useEditor();
  const isPopup = el.hasAttribute(POPUP_ATTR);
  if (!isPopup && !el.hasAttribute(PAGE_ATTR)) return null;
  const auto = el.getAttribute("data-storyly-popup-auto");
  const onScroll = el.getAttribute("data-storyly-popup-scroll");

  return (
    <PanelSection title={isPopup ? "Popup" : "Page"}>
      <Row label="Name">
        <TextInput
          value={el.getAttribute(NAME_ATTR) ?? ""}
          onCommit={(v) => {
            el.setAttribute(NAME_ATTR, v.slice(0, 40) || "Untitled");
            commit();
          }}
        />
      </Row>
      {isPopup && (
        <>
          <Row label="Arrives">
            <SelectInput
              label="Popup arrives"
              value={el.getAttribute("data-storyly-popup-style") ?? ""}
              options={POPUP_STYLES}
              onChange={(v) => {
                if (v) el.setAttribute("data-storyly-popup-style", v);
                else el.removeAttribute("data-storyly-popup-style");
                commit();
              }}
            />
          </Row>
          <Toggle
            label="Open by itself while scrolling"
            checked={onScroll !== null}
            onChange={(on) => {
              if (on) el.setAttribute("data-storyly-popup-scroll", "50");
              else el.removeAttribute("data-storyly-popup-scroll");
              commit();
            }}
          />
          {onScroll !== null && (
            <Row label="After">
              <Slider
                label="How much of the page has been seen"
                value={Number(onScroll) || 50}
                min={5}
                max={100}
                step={5}
                onChange={(v) => {
                  el.setAttribute("data-storyly-popup-scroll", String(v));
                  commit("popup-scroll");
                }}
                format={(v) => `${v}%`}
              />
            </Row>
          )}
          <Toggle
            label="Open by itself when the page opens"
            checked={auto !== null}
            onChange={(on) => {
              if (on) el.setAttribute("data-storyly-popup-auto", "2");
              else el.removeAttribute("data-storyly-popup-auto");
              commit();
            }}
          />
          {auto !== null && (
            <Row label="After">
              <Slider
                value={Number(auto) || 0}
                min={0}
                max={15}
                onChange={(v) => {
                  el.setAttribute("data-storyly-popup-auto", String(v));
                  commit("popup-auto");
                }}
                format={(v) => `${v}s`}
              />
            </Row>
          )}
          <Hint>Visitors close it with its buttons, the Esc key or a click outside the box.</Hint>
        </>
      )}
    </PanelSection>
  );
}
