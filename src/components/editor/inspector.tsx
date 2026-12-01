"use client";

// Right panel: everything about the selected element (or the whole page when nothing is selected).

import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  CornerLeftUp,
  Eye,
  EyeOff,
  Italic,
  Music,
  Smartphone,
  Trash2,
  Underline,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { DatePicker } from "@/components/ui/date-picker";
import { mapEmbedUrl, toEmbedUrl } from "@/lib/editor/blocks";
import {
  clearMobileStyles,
  elementName,
  hasMobileStyles,
  isPlainText,
  isTag,
  isTextElement,
  kindName,
  uniqueSlotId,
} from "@/lib/editor/dom";
import { isPart } from "@/lib/editor/pages";
import { ensureFont, FONTS } from "@/lib/editor/runtime";
import { humanizeSlotId, LABEL_ATTR, MEDIA_ATTR, setMedia, SLOT_ATTR, VIDEO_SRC_ATTR } from "@/lib/site-template";
import {
  ColorInput,
  IconButton,
  NumberRow,
  PanelSection,
  Row,
  Segmented,
  SelectInput,
  TextArea,
  TextInput,
  Toggle,
} from "./controls";
import { ActionSection, PartSection, SmartSection } from "./actions-section";
import { useEditor } from "./editor-context";
import { EffectsSection, GradientFields } from "./effects-section";
import { MotionSection } from "./motion-section";

const WEIGHTS = ["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((w) => ({ value: w, label: w }));

const DISPLAYS = [
  { value: "block", label: "Block" },
  { value: "flex", label: "Flex" },
  { value: "grid", label: "Grid" },
  { value: "inline-block", label: "Inline block" },
  { value: "inline", label: "Inline" },
];

/** "100.796875px" -> "100.8px" */
const tidy = (value: string) => value.replace(/-?\d+\.\d+/g, (n) => String(Number(Number(n).toFixed(1))));

const TABS = [
  { value: "content", label: "Content" },
  { value: "design", label: "Design" },
  { value: "motion", label: "Motion" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export function Inspector() {
  const editor = useEditor();
  const { doc, selected, mobile } = editor;
  const [chosenTab, setTab] = useState<Tab>("design");
  if (!doc) return null;
  const el = selected ?? doc.body;
  const isBody = el === doc.body;
  // The whole page has only a design
  const tab = isBody ? "design" : chosenTab;
  return (
    <div className="pb-10">
      <Header el={el} isBody={isBody} />
      {!isBody && (
        <div className="border-b border-zinc-100 p-3">
          <Segmented value={tab} onChange={setTab} options={[...TABS]} />
        </div>
      )}

      {mobile && tab === "design" && (
        <div className="m-4 flex items-start gap-2 rounded-lg bg-zinc-100 px-3 py-2.5 text-xs leading-5 text-zinc-700">
          <Smartphone size={14} className="mt-0.5 shrink-0" aria-hidden />
          <div className="flex-1">
            Style changes here apply to phones only.
            {hasMobileStyles(el) && (
              <button
                type="button"
                onClick={() => {
                  clearMobileStyles(el);
                  editor.commit();
                }}
                className="ml-1 font-medium underline underline-offset-2"
              >
                Reset phone styles
              </button>
            )}
          </div>
        </div>
      )}

      {tab === "content" && (
        <>
          <ContentSection el={el} />
          <PartSection el={el} />
          <SmartSection el={el} />
          {!isPart(el) && <ActionSection el={el} />}
          <SlotSection el={el} />
        </>
      )}
      {tab === "motion" && <MotionSection el={el} />}
      {tab === "design" && <DesignSections el={el} />}
    </div>
  );
}

/** Everything about how the element looks. */
function DesignSections({ el }: { el: HTMLElement }) {
  const { doc, mobile, setStyle } = useEditor();
  if (!doc) return null;
  // Read styles through the page's own window, so its media queries apply.
  const cs = (doc.defaultView ?? window).getComputedStyle(el);
  /** The value set on the element itself if any (desktop), else what the browser computed. */
  const value = (prop: string) => tidy((!mobile && el.style.getPropertyValue(prop)) || cs.getPropertyValue(prop));
  const set = (prop: string) => (v: string) => setStyle(el, prop, v);
  const text = isTextElement(el) || el === doc.body;
  const flexOrGrid = /flex|grid/.test(cs.display);

  return (
    <>
      {text && (
        <PanelSection title="Text">
          <Row label="Font">
            <SelectInput
              label="Font"
              value={cs.fontFamily.split(",")[0].replace(/["']/g, "").trim()}
              options={FONTS.map((f) => ({ value: f.value, label: f.label }))}
              onChange={(family) => {
                if (family) ensureFont(doc, family);
                set("font-family")(
                  family ? `"${family}", ${/Script|Vibes|Pacifico/.test(family) ? "cursive" : "sans-serif"}` : "",
                );
              }}
            />
          </Row>
          <div className="grid grid-cols-2 gap-2">
            <NumberRow label="Size" compact value={tidy(cs.fontSize)} onCommit={set("font-size")} />
            <Row label="Weight" compact>
              <SelectInput label="Weight" value={cs.fontWeight} options={WEIGHTS} onChange={set("font-weight")} />
            </Row>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <NumberRow label="Line" compact value={value("line-height")} onCommit={set("line-height")} />
            <NumberRow label="Spacing" compact value={value("letter-spacing")} onCommit={set("letter-spacing")} />
          </div>
          <Row label="Colour">
            <ColorInput value={cs.color} onChange={set("color")} />
          </Row>
          <Segmented
            value={cs.textAlign === "start" ? "left" : (cs.textAlign as "left")}
            onChange={set("text-align")}
            options={[
              { value: "left", label: "Align left", icon: <AlignLeft size={14} /> },
              { value: "center", label: "Centre", icon: <AlignCenter size={14} /> },
              { value: "right", label: "Align right", icon: <AlignRight size={14} /> },
              { value: "justify", label: "Justify", icon: <AlignJustify size={14} /> },
            ]}
          />
          <div className="flex gap-1">
            <IconButton
              label="Italic"
              active={cs.fontStyle === "italic"}
              onClick={() => set("font-style")(cs.fontStyle === "italic" ? "normal" : "italic")}
            >
              <Italic size={14} />
            </IconButton>
            <IconButton
              label="Underline"
              active={cs.textDecorationLine.includes("underline")}
              onClick={() => set("text-decoration")(cs.textDecorationLine.includes("underline") ? "none" : "underline")}
            >
              <Underline size={14} />
            </IconButton>
            <IconButton
              label="Uppercase"
              active={cs.textTransform === "uppercase"}
              onClick={() => set("text-transform")(cs.textTransform === "uppercase" ? "none" : "uppercase")}
            >
              <span className="text-[11px] font-semibold">AA</span>
            </IconButton>
          </div>
        </PanelSection>
      )}

      <PanelSection title="Size & spacing">
        <div className="grid grid-cols-2 gap-2">
          <NumberRow label="Width" compact value={value("width")} onCommit={set("width")} placeholder="auto" />
          <NumberRow label="Height" compact value={value("height")} onCommit={set("height")} placeholder="auto" />
        </div>
        <Row label="Max width">
          <TextInput value={value("max-width")} onCommit={set("max-width")} placeholder="none" />
        </Row>
        <BoxSides label="Padding" prop="padding" value={value} set={set} />
        <BoxSides label="Margin" prop="margin" value={value} set={set} />
        <Row label="Display">
          <SelectInput label="Display" value={cs.display} options={DISPLAYS} onChange={set("display")} />
        </Row>
        {flexOrGrid && (
          <>
            {cs.display.includes("flex") && (
              <Row label="Direction">
                <Segmented
                  value={cs.flexDirection.startsWith("column") ? "column" : "row"}
                  onChange={set("flex-direction")}
                  options={[
                    { value: "row", label: "Row" },
                    { value: "column", label: "Column" },
                  ]}
                />
              </Row>
            )}
            <Row label="Align">
              <SelectInput
                label="Align"
                value={cs.alignItems}
                onChange={set("align-items")}
                options={["normal", "flex-start", "center", "flex-end", "stretch"].map((v) => ({ value: v, label: v }))}
              />
            </Row>
            <Row label="Justify">
              <SelectInput
                label="Justify"
                value={cs.justifyContent}
                onChange={set("justify-content")}
                options={["normal", "flex-start", "center", "flex-end", "space-between", "space-around"].map((v) => ({
                  value: v,
                  label: v,
                }))}
              />
            </Row>
            <NumberRow label="Gap" value={value("gap")} onCommit={set("gap")} />
          </>
        )}
      </PanelSection>

      <BackgroundSection el={el} cs={cs} set={set} text={text} />

      <PanelSection title="Border" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-2">
          <NumberRow label="Radius" compact value={value("border-radius")} onCommit={set("border-radius")} />
          <NumberRow label="Width" compact value={value("border-width")} onCommit={set("border-width")} />
        </div>
        <Row label="Style">
          <SelectInput
            label="Style"
            value={cs.borderStyle.split(" ")[0]}
            onChange={set("border-style")}
            options={["none", "solid", "dashed", "dotted", "double"].map((v) => ({ value: v, label: v }))}
          />
        </Row>
        <Row label="Colour">
          <ColorInput value={cs.borderTopColor} onChange={set("border-color")} />
        </Row>
      </PanelSection>

      <EffectsSection el={el} cs={cs} set={set} text={text} />
    </>
  );
}

function Header({ el, isBody }: { el: HTMLElement; isBody: boolean }) {
  const { select, shift, duplicate, toggleHidden, remove, openMusic } = useEditor();
  const hidden = el.hasAttribute("data-storyly-hidden");
  return (
    <div className="sticky top-0 z-10 border-b border-zinc-100 bg-white px-4 py-3">
      <p className="text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
        {isBody ? "Page" : kindName(el)}
      </p>
      <p className="truncate text-sm font-medium text-zinc-900">{isBody ? "Whole page" : elementName(el)}</p>
      {el.closest("[data-storyly-music]") && (
        <button
          type="button"
          onClick={openMusic}
          className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 text-xs font-semibold text-white hover:bg-zinc-800"
        >
          <Music size={14} aria-hidden /> Change the song
        </button>
      )}
      {!isBody && (
        <div className="mt-2 flex gap-0.5">
          <IconButton label="Select parent" onClick={() => el.parentElement && select(el.parentElement)}>
            <CornerLeftUp size={15} />
          </IconButton>
          <IconButton label="Move up" onClick={() => shift(el, -1)}>
            <ArrowUp size={15} />
          </IconButton>
          <IconButton label="Move down" onClick={() => shift(el, 1)}>
            <ArrowDown size={15} />
          </IconButton>
          <IconButton label="Duplicate" onClick={() => duplicate(el)}>
            <Copy size={15} />
          </IconButton>
          <IconButton label={hidden ? "Show" : "Hide"} onClick={() => toggleHidden(el)} active={hidden}>
            {hidden ? <EyeOff size={15} /> : <Eye size={15} />}
          </IconButton>
          <IconButton label="Delete" onClick={() => remove(el)} className="ml-auto hover:bg-red-50 hover:text-red-600">
            <Trash2 size={15} />
          </IconButton>
        </div>
      )}
    </div>
  );
}

/** Four inputs: top, right, bottom, left. */
function BoxSides({
  label,
  prop,
  value,
  set,
}: {
  label: string;
  prop: "padding" | "margin";
  value: (prop: string) => string;
  set: (prop: string) => (v: string) => void;
}) {
  return (
    <div>
      <span className="mb-1 block text-xs text-zinc-500">{label}</span>
      <div className="grid grid-cols-4 gap-1">
        {(["top", "right", "bottom", "left"] as const).map((side) => (
          <label key={side} className="block">
            <TextInput value={value(`${prop}-${side}`)} onCommit={set(`${prop}-${side}`)} className="text-center" />
            <span className="mt-0.5 block text-center text-[10px] text-zinc-400 capitalize">{side}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function UploadButton({
  onUploaded,
  label = "Upload",
  accept = "image/*",
}: {
  onUploaded: (url: string) => void;
  label?: string;
  accept?: string;
}) {
  const { uploadImage } = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900 disabled:opacity-50"
      >
        <Upload size={13} aria-hidden />
        {busy ? "Uploading…" : label}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept={accept}
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          const url = await uploadImage(file);
          setBusy(false);
          if (url) onUploaded(url);
        }}
      />
    </>
  );
}

function ContentSection({ el }: { el: HTMLElement }) {
  const { commit, setStyle } = useEditor();
  const attr = (name: string) => el.getAttribute(name) ?? "";
  const setAttr = (name: string, key?: string) => (v: string) => {
    if (v) el.setAttribute(name, v);
    else el.removeAttribute(name);
    commit(key);
  };

  const parts: React.ReactNode[] = [];

  if (isPlainText(el)) {
    parts.push(
      <TextArea
        key="text"
        value={el.textContent ?? ""}
        onCommit={(v) => {
          el.textContent = v;
          commit();
        }}
      />,
    );
  } else if (isTextElement(el)) {
    parts.push(
      <p key="hint" className="text-xs leading-5 text-zinc-500">
        Double-click the text on the page to edit it.
      </p>,
    );
  }

  if (isTag(el, "IMG")) {
    const isMedia = el.hasAttribute(MEDIA_ATTR);
    const setSource = (url: string) => {
      if (isMedia && url) {
        setMedia(el, url);
        commit();
      } else setAttr("src")(url);
    };
    const source = attr(VIDEO_SRC_ATTR) || attr("src");
    parts.push(
      <div key="img" className="space-y-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={attr("src")} alt="" className="max-h-32 w-full rounded-md bg-zinc-100 object-contain" />
        <UploadButton
          label={isMedia ? "Upload photo or video" : "Replace photo"}
          accept={isMedia ? "image/*,video/mp4,video/quicktime,video/webm" : "image/*"}
          onUploaded={setSource}
        />
        {attr(VIDEO_SRC_ATTR) && (
          <p className="text-xs leading-5 text-zinc-500">Video added. It plays on the live page, not in the editor.</p>
        )}
        <Row label="Link">
          <TextInput
            value={source.startsWith("data:") ? "" : source}
            onCommit={setSource}
            type="url"
            placeholder="https://…"
          />
        </Row>
        <Row label="Alt text">
          <TextInput value={attr("alt")} onCommit={setAttr("alt")} placeholder="Describe the photo" />
        </Row>
        <Row label="Fit">
          <Segmented
            value={(el.style.objectFit || "") as "cover"}
            onChange={(v) => setStyle(el, "object-fit", v)}
            options={[
              { value: "cover", label: "Fill" },
              { value: "contain", label: "Fit" },
              { value: "fill", label: "Stretch" },
            ]}
          />
        </Row>
      </div>,
    );
  }

  // A link with an "On click" action gets its address from the action instead
  if (isTag(el, "A") && el.hasAttribute("data-storyly-action")) {
    parts.push(
      <p key="link" className="text-xs leading-5 text-zinc-500">
        Where this goes is set under <strong className="font-medium text-zinc-700">On click</strong> below.
      </p>,
    );
  } else if (isTag(el, "A")) {
    parts.push(
      <div key="link" className="space-y-2">
        <Row label="Link to">
          <TextInput value={attr("href")} onCommit={setAttr("href")} placeholder="https://…" />
        </Row>
        <Toggle
          label="Open in a new tab"
          checked={attr("target") === "_blank"}
          onChange={(on) => {
            if (on) {
              el.setAttribute("target", "_blank");
              el.setAttribute("rel", "noopener");
            } else el.removeAttribute("target");
            commit();
          }}
        />
      </div>,
    );
  }

  if (el.hasAttribute("data-storyly-countdown")) {
    parts.push(
      <DateTimeInput
        key="countdown"
        value={attr("data-storyly-countdown")}
        onChange={setAttr("data-storyly-countdown")}
      />,
    );
  }

  if (el.hasAttribute("data-storyly-map")) {
    parts.push(
      <Row key="map" label="Place">
        <TextInput
          value={attr("data-storyly-map")}
          placeholder="Address or place name"
          onCommit={(place) => {
            el.setAttribute("data-storyly-map", place);
            el.querySelector("iframe")?.setAttribute("src", mapEmbedUrl(place));
            commit();
          }}
        />
      </Row>,
    );
  }

  if (el.hasAttribute("data-storyly-video")) {
    parts.push(
      <Row key="video" label="Video link">
        <TextInput
          value={attr("data-storyly-video")}
          placeholder="YouTube or Vimeo link"
          onCommit={(url) => {
            el.setAttribute("data-storyly-video", url);
            el.querySelector("iframe")?.setAttribute("src", toEmbedUrl(url));
            commit();
          }}
        />
      </Row>,
    );
  }

  if (!parts.length) return null;
  return <PanelSection title="Content">{parts}</PanelSection>;
}

const two = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, h) => ({
  value: two(h),
  label: `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`,
}));
const MINUTES = Array.from({ length: 12 }, (_, i) => ({ value: two(i * 5), label: `:${two(i * 5)}` }));

/** A date and time, kept as "2027-01-31T19:30". */
function DateTimeInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [date = "", time = ""] = value.split("T");
  const [hour = "00", minute = "00"] = time.split(":");
  const save = (next: { date?: string; hour?: string; minute?: string }) => {
    const all = { date, hour: hour || "00", minute, ...next };
    if (all.date) onChange(`${all.date}T${all.hour}:${all.minute}`);
  };
  return (
    <div className="space-y-2">
      <p className="text-xs text-zinc-500">Counts to</p>
      <DatePicker label="Counts to" value={date} onChange={(next) => save({ date: next })} />
      <div className="grid grid-cols-2 gap-2">
        <SelectInput label="Hour" value={hour} options={HOURS} onChange={(next) => save({ hour: next })} />
        <SelectInput label="Minute" value={minute} options={MINUTES} onChange={(next) => save({ minute: next })} />
      </div>
    </div>
  );
}

/** Turn an element into a part users fill in when they make a page from this template. */
function SlotSection({ el }: { el: HTMLElement }) {
  const { doc, commit } = useEditor();
  if (!doc || !(isTextElement(el) || isTag(el, "IMG"))) return null;
  const isSlot = el.hasAttribute(SLOT_ATTR);
  const label = el.getAttribute(LABEL_ATTR) || (isSlot ? humanizeSlotId(el.getAttribute(SLOT_ATTR)!) : "");

  return (
    <PanelSection title="For users">
      <Toggle
        label="Users can edit this"
        checked={isSlot}
        onChange={(on) => {
          if (on) {
            const name = isTag(el, "IMG") ? "Photo" : elementName(el).slice(0, 24);
            el.setAttribute(SLOT_ATTR, uniqueSlotId(doc, name));
            el.setAttribute(LABEL_ATTR, name);
          } else {
            el.removeAttribute(SLOT_ATTR);
            el.removeAttribute(LABEL_ATTR);
          }
          commit();
        }}
      />
      {isSlot && (
        <Row label="Field name">
          <TextInput
            value={label}
            placeholder="e.g. Your name"
            onCommit={(v) => {
              el.setAttribute(LABEL_ATTR, v.slice(0, 60) || "Field");
              commit();
            }}
          />
        </Row>
      )}
      <p className="text-xs leading-5 text-zinc-500">
        {isSlot
          ? `Users will see a “${label || "Field"}” ${isTag(el, "IMG") ? "photo picker" : "text box"} when they make their page.`
          : "Turn on to let users change this when they make their own page."}
      </p>
    </PanelSection>
  );
}

function BackgroundSection({
  el,
  cs,
  set,
  text,
}: {
  el: HTMLElement;
  text: boolean;
  cs: CSSStyleDeclaration;
  set: (prop: string) => (v: string) => void;
}) {
  const image = cs.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] ?? "";
  const gradient = cs.backgroundImage.includes("gradient") ? cs.backgroundImage : "";
  return (
    <PanelSection title="Background" defaultOpen={el.tagName === "BODY"}>
      <Row label="Colour">
        <ColorInput value={cs.backgroundColor} onChange={set("background-color")} />
      </Row>
      <Row label="Image">
        <div className="space-y-1.5">
          <UploadButton
            label={image ? "Replace image" : "Upload image"}
            onUploaded={(url) => {
              set("background-image")(`url("${url}")`);
              if (cs.backgroundSize === "auto") {
                set("background-size")("cover");
                set("background-position")("center");
              }
            }}
          />
          {(image || gradient) && (
            <button
              type="button"
              onClick={() => {
                set("background-image")("none");
                // Letters that only showed the gradient must be visible again
                for (const prop of ["-webkit-background-clip", "background-clip", "-webkit-text-fill-color"])
                  set(prop)("");
              }}
              className="text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-900"
            >
              Remove {image ? "image" : "gradient"}
            </button>
          )}
        </div>
      </Row>
      <GradientFields el={el} cs={cs} text={text} />
      {image && (
        <Row label="Size" compact>
          <Segmented
            value={
              (cs.backgroundSize === "cover" || cs.backgroundSize === "contain" ? cs.backgroundSize : "") as "cover"
            }
            onChange={set("background-size")}
            options={[
              { value: "cover", label: "Fill" },
              { value: "contain", label: "Fit" },
            ]}
          />
        </Row>
      )}
    </PanelSection>
  );
}
