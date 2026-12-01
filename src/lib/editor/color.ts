// Colours for the editor: reading any CSS colour the browser reports, and moving between RGB and HSV.

/** Red, green and blue from 0 to 255; alpha from 0 to 1. */
export type Rgba = { r: number; g: number; b: number; a: number };
/** Hue from 0 to 360; the rest from 0 to 1. */
export type Hsva = { h: number; s: number; v: number; a: number };

const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));

/** "#f7c", "#f7c87380", "rgb(247, 200, 115)", "rgb(247 200 115 / 50%)"… or null for anything else. */
export function parseColor(text: string): Rgba | null {
  const value = text.trim().toLowerCase();
  const hex = value.match(/^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/)?.[1];
  if (hex) {
    const full = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex;
    const [r, g, b, a = 255] = full.match(/../g)!.map((pair) => parseInt(pair, 16));
    return { r, g, b, a: a / 255 };
  }
  const parts = value
    .match(/^rgba?\((.+)\)$/)?.[1]
    .split(/[\s,/]+/)
    .filter(Boolean);
  if (!parts || parts.length < 3) return null;
  const [r, g, b] = parts.map((p) => (p.endsWith("%") ? parseFloat(p) * 2.55 : parseFloat(p)));
  const alpha = parts[3] ?? "1";
  const a = alpha.endsWith("%") ? parseFloat(alpha) / 100 : parseFloat(alpha);
  if ([r, g, b, a].some(Number.isNaN)) return null;
  return { r: clamp(r, 255), g: clamp(g, 255), b: clamp(b, 255), a: clamp(a, 1) };
}

/** "#f7c873", or "rgba(247, 200, 115, 0.5)" when see-through. */
export function formatColor({ r, g, b, a }: Rgba) {
  const [red, green, blue] = [r, g, b].map(Math.round);
  if (a < 0.995) return `rgba(${red}, ${green}, ${blue}, ${Math.round(a * 100) / 100})`;
  return `#${[red, green, blue].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

export function toHsva({ r, g, b, a }: Rgba): Hsva {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  let h = 0;
  if (range) {
    if (max === r) h = ((g - b) / range) % 6;
    else if (max === g) h = (b - r) / range + 2;
    else h = (r - g) / range + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max ? range / max : 0, v: max / 255, a };
}

export function toRgba({ h, s, v, a }: Hsva): Rgba {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return { r: channel(5), g: channel(3), b: channel(1), a };
}

/** The same colour moved round the colour wheel. Greys stay grey. */
export function shiftHue(color: string, degrees: number) {
  const rgba = parseColor(color);
  if (!rgba) return color;
  const hsva = toHsva(rgba);
  return formatColor(toRgba({ ...hsva, h: (hsva.h + degrees + 360) % 360 }));
}

/** The colours a page uses most, for quick picking. */
export function pageColors(doc: Document, limit = 16) {
  const counts = new Map<string, number>();
  const view = doc.defaultView;
  if (!view) return [];
  for (const el of Array.from(doc.body.querySelectorAll("*")).slice(0, 400)) {
    const style = view.getComputedStyle(el);
    for (const value of [style.color, style.backgroundColor, style.borderTopColor]) {
      const rgba = parseColor(value);
      if (!rgba || rgba.a < 0.5) continue;
      const hex = formatColor({ ...rgba, a: 1 });
      counts.set(hex, (counts.get(hex) ?? 0) + 1);
    }
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([hex]) => hex);
}
