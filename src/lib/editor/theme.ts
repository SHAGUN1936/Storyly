// The page's own theme: the colours it keeps as CSS variables on :root ("--gold: #f7c873").
// Changes go into <style data-storyly-theme>, so the original colours stay in the page and can be put back.
// Custom CSS is kept the same way, in <style data-storyly-custom>.

import { formatColor, parseColor, shiftHue } from "./color";

export type ThemeColor = { name: string; original: string; value: string };

function ownSheet(doc: Document, attr: "data-storyly-theme" | "data-storyly-custom", create: boolean) {
  let style = doc.head.querySelector<HTMLStyleElement>(`style[${attr}]`);
  if (!style && create) {
    style = doc.createElement("style");
    style.setAttribute(attr, "");
  }
  // Last, so it wins over the page's own styles. Custom CSS comes after the theme.
  if (style && create) doc.head.append(style);
  return style;
}

function changes(doc: Document) {
  const text = ownSheet(doc, "data-storyly-theme", false)?.textContent ?? "";
  return new Map([...text.matchAll(/(--[\w-]+):\s*([^;}]+)/g)].map((m) => [m[1], m[2].trim()]));
}

export function themeColors(doc: Document): ThemeColor[] {
  const changed = changes(doc);
  const found = new Map<string, string>();
  for (const style of Array.from(doc.querySelectorAll<HTMLStyleElement>("style"))) {
    if (["theme", "custom", "runtime", "mobile"].some((n) => style.hasAttribute(`data-storyly-${n}`))) continue;
    if (style.hasAttribute("data-sl-editor")) continue;
    for (const rule of Array.from(style.sheet?.cssRules ?? [])) {
      const { selectorText, style: values } = rule as CSSStyleRule;
      if (selectorText !== ":root") continue;
      for (const name of Array.from(values)) {
        if (!name.startsWith("--")) continue;
        const color = parseColor(values.getPropertyValue(name));
        if (color) found.set(name, formatColor(color));
      }
    }
  }
  return [...found].map(([name, original]) => ({ name, original, value: changed.get(name) ?? original }));
}

/** "--gold2" -> "Gold 2" */
export const colorLabel = (name: string) => {
  const words = name
    .slice(2)
    .replace(/[-_]+/g, " ")
    .replace(/(\D)(\d)/g, "$1 $2");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Saves the colours that differ from the page's original ones. */
export function saveThemeColors(doc: Document, colors: ThemeColor[]) {
  // The value is written into CSS, so only real colours get through
  const different = colors.flatMap(({ name, original, value }) => {
    const color = parseColor(value);
    const clean = color && formatColor(color);
    return clean && clean !== original ? [`${name}: ${clean}`] : [];
  });
  if (!different.length) {
    ownSheet(doc, "data-storyly-theme", false)?.remove();
    return;
  }
  ownSheet(doc, "data-storyly-theme", true)!.textContent = `:root { ${different.join("; ")}; }`;
  const custom = ownSheet(doc, "data-storyly-custom", false);
  if (custom) doc.head.append(custom);
}

/** Every colour moved round the colour wheel from its original. */
export const shiftTheme = (colors: ThemeColor[], degrees: number) =>
  colors.map((c) => ({ ...c, value: shiftHue(c.original, degrees) }));

export const customCss = (doc: Document) => ownSheet(doc, "data-storyly-custom", false)?.textContent ?? "";

export function saveCustomCss(doc: Document, css: string) {
  if (!css.trim()) {
    ownSheet(doc, "data-storyly-custom", false)?.remove();
    return;
  }
  // "</style" would end the block and let the rest into the page as HTML
  ownSheet(doc, "data-storyly-custom", true)!.textContent = css.replace(/<\/(?=style)/gi, "<\\/");
}
