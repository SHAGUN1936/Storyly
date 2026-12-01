"use client";

// Inspector sections for looks beyond the basics: photo-style filters, blending, shadows and gradients.

import { formatColor, parseColor } from "@/lib/editor/color";
import { ColorInput, PanelSection, Row, Segmented, SelectInput, Slider, Toggle } from "./controls";
import { useEditor } from "./editor-context";

type Set = (prop: string) => (value: string) => void;

const SHADOWS = [
  { value: "none", label: "None" },
  { value: "0 1px 3px rgba(0,0,0,.12)", label: "S" },
  { value: "0 8px 24px rgba(0,0,0,.12)", label: "M" },
  { value: "0 20px 50px rgba(0,0,0,.18)", label: "L" },
];

const TEXT_SHADOWS = [
  { value: "none", label: "None" },
  { value: "0 2px 8px rgba(0,0,0,.45)", label: "Soft" },
  { value: "0 0 22px currentcolor", label: "Glow" },
  { value: "2px 3px 0 rgba(0,0,0,.6)", label: "Hard" },
];

const FILTERS = [
  { name: "blur", label: "Blur", max: 20, step: 1, unit: "px", normal: 0 },
  { name: "brightness", label: "Brightness", max: 2, step: 0.05, unit: "", normal: 1 },
  { name: "contrast", label: "Contrast", max: 2, step: 0.05, unit: "", normal: 1 },
  { name: "saturate", label: "Saturation", max: 3, step: 0.05, unit: "", normal: 1 },
  { name: "sepia", label: "Sepia", max: 1, step: 0.05, unit: "", normal: 0 },
  { name: "grayscale", label: "Grey", max: 1, step: 0.05, unit: "", normal: 0 },
  { name: "hue-rotate", label: "Hue", max: 360, step: 5, unit: "deg", normal: 0 },
];

const BLENDS = [
  { value: "normal", label: "Normal" },
  { value: "multiply", label: "Multiply" },
  { value: "screen", label: "Screen" },
  { value: "overlay", label: "Overlay" },
  { value: "soft-light", label: "Soft light" },
  { value: "color-dodge", label: "Colour dodge" },
  { value: "difference", label: "Difference" },
  { value: "luminosity", label: "Luminosity" },
];

/** Which preset is in use ("" for anything else). The browser may write the same shadow differently. */
function activePreset(el: HTMLElement, prop: string, current: string, presets: { value: string }[]) {
  const view = el.ownerDocument.defaultView ?? window;
  const probe = el.ownerDocument.createElement("div");
  // currentcolor must become the element's own colour to be comparable
  probe.style.color = view.getComputedStyle(el).color;
  el.ownerDocument.body.append(probe);
  const found = presets.find((preset) => {
    probe.style.setProperty(prop, preset.value);
    return view.getComputedStyle(probe).getPropertyValue(prop) === current;
  });
  probe.remove();
  return found?.value ?? "";
}

export function EffectsSection({
  el,
  cs,
  set,
  text,
}: {
  el: HTMLElement;
  cs: CSSStyleDeclaration;
  set: Set;
  text: boolean;
}) {
  // "blur(4px) sepia(0.3)" -> ["blur(4px)", "sepia(0.3)"]. Anything else in the filter is kept as it is.
  const parts = cs.filter === "none" ? [] : (cs.filter.match(/[\w-]+\((?:[^()]|\([^()]*\))*\)/g) ?? []);
  const readFilter = (name: string, normal: number) => {
    const part = parts.find((p) => p.startsWith(`${name}(`));
    return part ? parseFloat(part.slice(name.length + 1)) : normal;
  };
  const writeFilter = (name: string, value: number, unit: string, normal: number) => {
    const others = parts.filter((p) => !p.startsWith(`${name}(`));
    set("filter")([...others, ...(value === normal ? [] : [`${name}(${value}${unit})`])].join(" "));
  };
  const behind = parseFloat(cs.getPropertyValue("backdrop-filter").match(/blur\(([\d.]+)px/)?.[1] ?? "0");

  return (
    <>
      <PanelSection title="Effects" defaultOpen={false}>
        <Row label="Opacity">
          <Slider
            label="Opacity"
            value={Math.round(Number(cs.opacity) * 100)}
            min={0}
            max={100}
            onChange={(v) => set("opacity")(v === 100 ? "" : String(v / 100))}
            format={(v) => `${v}%`}
          />
        </Row>
        <Row label="Rotate">
          <Slider
            label="Rotate"
            value={parseFloat(cs.rotate) || 0}
            min={-180}
            max={180}
            onChange={(v) => set("rotate")(v ? `${v}deg` : "")}
            format={(v) => `${v}°`}
          />
        </Row>
        <Row label="Shadow">
          <Segmented
            value={activePreset(el, "box-shadow", cs.boxShadow, SHADOWS)}
            onChange={set("box-shadow")}
            options={SHADOWS}
          />
        </Row>
        {text && (
          <Row label="Text shadow">
            <Segmented
              value={activePreset(el, "text-shadow", cs.textShadow, TEXT_SHADOWS)}
              onChange={set("text-shadow")}
              options={TEXT_SHADOWS}
            />
          </Row>
        )}
        <Row label="Blend">
          <SelectInput label="Blend" value={cs.mixBlendMode} options={BLENDS} onChange={set("mix-blend-mode")} />
        </Row>
        <Row label="Glass">
          <Slider
            label="Blur what is behind"
            value={behind}
            min={0}
            max={40}
            onChange={(v) => set("backdrop-filter")(v ? `blur(${v}px)` : "")}
            format={(v) => `${v}px`}
          />
        </Row>
      </PanelSection>
      <PanelSection title="Filters" defaultOpen={false}>
        {FILTERS.map(({ name, label, max, step, unit, normal }) => (
          <Row key={name} label={label}>
            <Slider
              label={label}
              value={readFilter(name, normal)}
              min={0}
              max={max}
              step={step}
              onChange={(v) => writeFilter(name, v, unit, normal)}
              format={(v) => (unit ? `${v}${unit === "deg" ? "°" : unit}` : `${Math.round(v * 100)}%`)}
            />
          </Row>
        ))}
        {parts.length > 0 && (
          <button
            type="button"
            onClick={() => set("filter")("")}
            className="text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-900"
          >
            Reset filters
          </button>
        )}
      </PanelSection>
    </>
  );
}

const COLOR = "(#[\\da-f]+|rgba?\\([^)]*\\))(?:\\s+\\d+%)?";
const GRADIENT = new RegExp(`^linear-gradient\\((?:([\\d.]+)deg,\\s*)?${COLOR},\\s*${COLOR}\\)$`, "i");

/** A two-colour gradient behind the element, or through its letters. */
export function GradientFields({ el, cs, text }: { el: HTMLElement; cs: CSSStyleDeclaration; text: boolean }) {
  const { setStyle } = useEditor();
  const found = cs.backgroundImage.match(GRADIENT);
  const angle = found ? Number(found[1] ?? 180) : 135;
  const read = (value: string | undefined, fallback: string) => {
    const color = parseColor(value ?? "");
    return color ? formatColor(color) : fallback;
  };
  const from = read(found?.[2], "#f7c873");
  const to = read(found?.[3], "#a11d48");
  const clipped = cs.getPropertyValue("-webkit-background-clip") === "text";

  const write = (next: { angle?: number; from?: string; to?: string }) => {
    const g = { angle, from, to, ...next };
    setStyle(el, "background-image", `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`);
  };
  const clip = (on: boolean) => {
    for (const prop of ["-webkit-background-clip", "background-clip"]) setStyle(el, prop, on ? "text" : "");
    setStyle(el, "-webkit-text-fill-color", on ? "transparent" : "");
  };

  if (!found) {
    return (
      <button
        type="button"
        onClick={() => write({})}
        className="h-8 w-full rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900"
      >
        {cs.backgroundImage === "none" ? "Add a gradient" : "Replace with a gradient"}
      </button>
    );
  }
  return (
    <div className="space-y-2.5">
      <div className="h-8 rounded-md border border-zinc-200" style={{ background: cs.backgroundImage }} />
      <Row label="From">
        <ColorInput label="Gradient from" value={from} onChange={(v) => v && write({ from: v })} />
      </Row>
      <Row label="To">
        <ColorInput label="Gradient to" value={to} onChange={(v) => v && write({ to: v })} />
      </Row>
      <Row label="Angle">
        <Slider
          label="Gradient angle"
          value={angle}
          min={0}
          max={360}
          step={5}
          onChange={(v) => write({ angle: v })}
          format={(v) => `${v}°`}
        />
      </Row>
      {(text || clipped) && <Toggle label="Only inside the letters" checked={clipped} onChange={clip} />}
    </div>
  );
}
