// Reading, changing and playing an element's animation in the editor.
//   data-storyly-anim      which animation
//   data-storyly-anim-on   when: "scroll", "hover" or "click" (nothing = when the page opens)
//   --sl-dur, --sl-delay   seconds; --sl-ease, --sl-repeat

import { restoreTrigger } from "./dom";

export const ANIM = "data-storyly-anim";
export const ANIM_ON = "data-storyly-anim-on";

export type Trigger = "load" | "scroll" | "hover" | "click";

export const triggerOf = (el: Element) =>
  (el.getAttribute("data-sl-playing") ?? el.getAttribute(ANIM_ON) ?? "load") as Trigger;

export function setTrigger(el: Element, trigger: Trigger) {
  el.removeAttribute("data-sl-playing");
  if (trigger === "load") el.removeAttribute(ANIM_ON);
  else el.setAttribute(ANIM_ON, trigger);
}

/** A time set on the element, in seconds. */
export function readSeconds(el: HTMLElement, name: "--sl-dur" | "--sl-delay", fallback: number) {
  const value = parseFloat(el.style.getPropertyValue(name));
  return Number.isNaN(value) ? fallback : value;
}

export function writeSeconds(el: HTMLElement, name: "--sl-dur" | "--sl-delay", seconds: number) {
  el.style.setProperty(name, `${Math.round(Math.max(0, seconds) * 100) / 100}s`);
}

export function clearAnimation(el: HTMLElement) {
  el.removeAttribute(ANIM);
  setTrigger(el, "load");
  for (const name of ["--sl-dur", "--sl-delay", "--sl-ease", "--sl-repeat"]) el.style.removeProperty(name);
  if (!el.getAttribute("style")) el.removeAttribute("style");
}

const timers = new WeakMap<Element, number>();

/** Plays animations again from the start, whatever starts them on the live page. Leaves the page as it was. */
export function play(elements: HTMLElement[]) {
  const before = elements.map((el) => {
    clearTimeout(timers.get(el));
    restoreTrigger(el);
    return { name: el.getAttribute(ANIM), on: el.getAttribute(ANIM_ON) };
  });
  elements.forEach((el) => {
    el.removeAttribute(ANIM);
    el.removeAttribute(ANIM_ON);
  });
  // The browser only starts over once it has seen them without an animation
  elements.forEach((el) => void el.offsetWidth);
  elements.forEach((el, i) => {
    const { name, on } = before[i];
    if (name) el.setAttribute(ANIM, name);
    if (!on) return;
    // Until it has played, it runs as if the page had just opened
    el.setAttribute("data-sl-playing", on);
    const style = el.ownerDocument.defaultView?.getComputedStyle(el);
    const seconds =
      (parseFloat(style?.animationDuration ?? "") || 0.8) + (parseFloat(style?.animationDelay ?? "") || 0);
    timers.set(
      el,
      window.setTimeout(() => restoreTrigger(el), (seconds + 0.1) * 1000),
    );
  });
}
