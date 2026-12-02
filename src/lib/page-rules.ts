// Rules for pages made from a "site" template, shared by the forms and the server:
// - the name is chosen first, becomes part of the link, and can never change once the page exists
// - everything else can change until the page's date has passed; after that the page is view-only

import { RECIPIENT_MAX } from "./constants";

/** Dates are whole days in India, so "today" is the same for everyone and on every server. */
const TIME_ZONE = "Asia/Kolkata";

/** Today as YYYY-MM-DD. */
export function today(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** A page can be edited through the end of its date. Pages without a date were made before this rule: view-only. */
export function canEditPage(page: { status: string; eventDate: string | null }, now = new Date()) {
  return page.status === "completed" && !!page.eventDate && page.eventDate >= today(now);
}

/** What is wrong with a page's date (YYYY-MM-DD), or null when it is fine. */
export function eventDateProblem(value: string, now = new Date()) {
  const date = new Date(`${value}T00:00:00Z`);
  const real = /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(date.getTime()) && date.toISOString().startsWith(value);
  if (!real) return "Choose the date.";
  if (value < today(now)) return "Choose today or a later date.";
  return null;
}

/** The name as it is saved: no line breaks or extra spaces. */
export const cleanName = (name: string) => name.replace(/\s+/g, " ").trim();

/** What is wrong with a name, or null when it is fine. */
export function nameProblem(name: string) {
  const clean = cleanName(name);
  if (!/[\p{L}\p{N}]/u.test(clean)) return "Enter the name of the person this is for.";
  if (clean.length > RECIPIENT_MAX) return `The name can be up to ${RECIPIENT_MAX} characters.`;
  return null;
}

/** The name as it appears in the link: "Riya Sharma" -> "riya-sharma". Empty when it has no Latin letters or digits. */
export function nameSlug(name: string) {
  return name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 30)
    .replace(/^-+|-+$/g, "");
}

/** How long the end of a share link can be, when the owner or an admin chooses it. */
export const LINK_MIN = 3;
export const LINK_MAX = 50;

/** What someone typed for the end of their link, as it will be saved: "Riya's Birthday!" -> "riyas-birthday". */
export function cleanLink(text: string) {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LINK_MAX)
    .replace(/-+$/, "");
}

/** What is wrong with a chosen link end (already cleaned), or null when it is fine. */
export function linkProblem(link: string) {
  if (link.length < LINK_MIN) return `Use at least ${LINK_MIN} letters or numbers.`;
  return null;
}

/** The QR card the owner saved: which picture is behind the code, its colour, and the two lines of text. */
export type QrDesign = { picture: string; ink: string; title: string; caption: string };
export const QR_TEXT_MAX = 40;

/** A saved QR design cleaned to safe values (any shape in, a valid QrDesign out). */
export function cleanQrDesign(raw: unknown): QrDesign {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, QR_TEXT_MAX) : "");
  const picture = typeof r.picture === "string" && /^https:\/\/\S+$/i.test(r.picture) ? r.picture : "";
  const ink = typeof r.ink === "string" && /^#[0-9a-f]{6}$/i.test(r.ink) ? r.ink.toLowerCase() : "";
  return { picture, ink, title: text(r.title), caption: text(r.caption) };
}

/** "5 December 2026" -> "2026-12-05" (what formatEventDate makes), or "" when it isn't such a date. */
export function readFormattedDate(text: string) {
  const date = new Date(`${text.trim()} UTC`);
  if (!/^\d{1,2} [a-z]+ \d{4}$/i.test(text.trim()) || isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

/** "2026-12-05" -> "5 December 2026" */
export function formatEventDate(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
