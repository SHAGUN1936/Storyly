// Keeps unsaved work in this browser, in case the tab closes or the computer turns off before saving.
// Storage can be full or blocked (private windows); the editor works the same without it.

export type Recovered = { html: string; at: number };

const keyFor = (id: string) => `storyly-unsaved:${id}`;
/** Browsers allow about 5 MB per site. */
const MAX_LENGTH = 1_500_000;

export function keepUnsaved(id: string, html: string) {
  try {
    if (html.length > MAX_LENGTH) localStorage.removeItem(keyFor(id));
    else localStorage.setItem(keyFor(id), JSON.stringify({ html, at: Date.now() } satisfies Recovered));
  } catch {
    // Not available
  }
}

export function forgetUnsaved(id: string) {
  try {
    localStorage.removeItem(keyFor(id));
  } catch {
    // Not available
  }
}

export function findUnsaved(id: string): Recovered | null {
  try {
    const value = JSON.parse(localStorage.getItem(keyFor(id)) ?? "null") as Partial<Recovered> | null;
    if (typeof value?.html !== "string" || typeof value.at !== "number") return null;
    return { html: value.html, at: value.at };
  } catch {
    return null;
  }
}
