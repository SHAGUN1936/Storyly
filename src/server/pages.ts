// Pages: a user's own copy of a template with all their edits ("My pages").
//
// status "draft"     → still being edited
// status "pending"   → video template waiting for processPage()
// status "completed" → published and shareable at /for/<shareSlug>

import "server-only";
import type { Page, Prisma } from "@prisma/client";
import { customAlphabet } from "nanoid";
import QRCode from "qrcode";
import { z } from "zod";
import { sharePath, siteUrl } from "@/config/site";
import { uploadToCloudinary, videoThumbnailOf } from "@/lib/cloudinary";
import { db } from "@/lib/db";
import { renderVideo } from "@/lib/ffmpeg";
import { isPageFont } from "@/lib/fonts";
import { HttpError } from "@/lib/http";
import {
  canEditPage,
  cleanLink,
  cleanName,
  cleanQrDesign,
  eventDateProblem,
  linkProblem,
  nameProblem,
  nameSlug,
  readFormattedDate,
} from "@/lib/page-rules";
import {
  hasWishForm,
  isSiteStructure,
  readSlots,
  showsRecipient,
  type Slot,
  type SiteStructure,
} from "@/lib/site-template";
import { parseSong } from "@/lib/song";
import {
  isJsonObject,
  isWebPageStructure,
  parseStructure,
  resolveStructureSnapshot,
  stripHtmlFields,
  type JsonObject,
} from "@/lib/structure";
import { isImageUrl, toId } from "@/lib/utils";
import type { createPageSchema, saveDraftSchema } from "@/lib/validators";
import { findSourceTemplate, type TemplateSourceType } from "./templates";

const randomSlug = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 12);

/** The random part keeps links unguessable; the name in front shows who the page is for. */
const newShareSlug = (name?: string | null) => [nameSlug(name ?? ""), randomSlug()].filter(Boolean).join("-");

type SourceTemplate = Awaited<ReturnType<typeof findSourceTemplate>>;

// ---------- Small helpers ----------

const asObject = (value: unknown): JsonObject => (isJsonObject(value) ? value : {});

/** Customizations ready to save: html stripped (pure JSON rule). */
const toJson = (value: JsonObject) => stripHtmlFields(value) as Prisma.InputJsonObject;

/** Slot values and media URLs the user filled in. */
function filledMedia(customizations: JsonObject) {
  const slots = Object.values(asObject(customizations.slots)).filter(Boolean);
  const media = Array.isArray(customizations.mediaUrls) ? customizations.mediaUrls : [];
  return { slots, media };
}

/** Card thumbnail: first slot image, then first uploaded image, then the template's, then the current one. */
function pickThumbnail(customizations: JsonObject, ...fallbacks: Array<string | null | undefined>) {
  const { slots, media } = filledMedia(customizations);
  const image = slots.find(isImageUrl) ?? media.find(isImageUrl);
  return (image as string | undefined) ?? fallbacks.find(Boolean) ?? "";
}

/** A structure the client legitimately holds for a template that was since deleted/unpublished. */
function hasUsableStructure(raw: unknown) {
  const s = parseStructure(raw);
  return !!s && (isWebPageStructure(s) || isJsonObject(s.builderState));
}

/**
 * Copies the template's name/category/thumbnail onto the page the first time,
 * so "My pages" still shows them after the admin renames or deletes the template.
 */
function withTemplateMeta(customizations: JsonObject, template: SourceTemplate): JsonObject {
  if (!template) return customizations;
  return {
    templateId: template.id,
    templateName: template.name ?? "",
    templateCategory: template.category ?? "",
    templateThumb: template.thumbnailUrl ?? "",
    ...customizations,
  };
}

/** Adds the resolved structure snapshot, when there is one. */
function withSnapshot(customizations: JsonObject, template: SourceTemplate): JsonObject {
  const snapshot = resolveStructureSnapshot(customizations, template?.structure);
  return snapshot ? { ...customizations, structureSnapshot: snapshot } : customizations;
}

async function ownedPage(id: string, userId: string, notFound = "Page not found") {
  const page = toId(id) ? await db.page.findUnique({ where: { id } }) : null;
  if (!page || page.userId !== userId) throw new HttpError(404, notFound);
  return page;
}

/**
 * Pages made from a site template are only created and changed by createSitePage() and updateSitePage(),
 * which keep the name and the date rules. The general save functions must refuse them, whether the page
 * already is one or the request tries to turn it into one.
 */
function refuseSitePage(customizations: JsonObject, page?: Page) {
  if (page?.eventDate || isSiteStructure(customizations.structureSnapshot)) {
    throw new HttpError(400, "This page can only be edited from My pages.");
  }
}

/** Template info shown next to a page (name, category, thumbnail, structure). */
function templateSummary(template: SourceTemplate) {
  if (!template) return null;
  const { id, name, category, description, thumbnailUrl, structure } = template;
  return { id, name, category, description, thumbnailUrl, structure };
}

/** Attaches each page's source template, loading all templates in two queries. */
async function withTemplates(pages: Page[]) {
  const idsBy = (source: TemplateSourceType) => [
    ...new Set(pages.filter((p) => p.sourceType === source).map((p) => p.templateId)),
  ];
  const [official, community] = await Promise.all([
    db.template.findMany({ where: { id: { in: idsBy("Template") } } }),
    db.builderTemplate.findMany({ where: { id: { in: idsBy("BuilderTemplate") } } }),
  ]);
  const byId = new Map<string, SourceTemplate>([...official, ...community].map((t) => [t.id, t]));
  return pages.map((page) => ({ ...page, template: templateSummary(byId.get(page.templateId) ?? null) }));
}

// ---------- Reading ----------

export async function listMyPages(userId: string) {
  const pages = await db.page.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
  return withTemplates(pages);
}

export async function getMyPage(id: string, userId: string) {
  const [page] = await withTemplates([await ownedPage(id, userId)]);
  return page;
}

/** A published page for its public link (/for/<slug>). */
export async function getSharedPage(slug: string) {
  const page = await db.page.findUnique({ where: { shareSlug: slug } });
  if (!page || page.status !== "completed") return null;
  const template = await findSourceTemplate(page.templateId, page.sourceType);
  const customizations = asObject(page.customizations);
  return {
    id: page.id,
    recipientName: page.recipientName,
    videoUrl: page.videoUrl,
    thumbnailUrl: page.thumbnailUrl,
    shareSlug: page.shareSlug,
    /** The address itself stays private. */
    acceptsWishes: !!page.wishEmail,
    createdAt: page.createdAt,
    template: templateSummary(template),
    customizations: {
      ...customizations,
      structureSnapshot: resolveStructureSnapshot(customizations, template?.structure),
    } as JsonObject,
  };
}

/** Who is asking: the page's owner, or an admin, who can share and change the link of any page. */
type Actor = { id: string; role: string };

/** The page, when `actor` may share it and change its link. */
async function sharablePage(id: string, actor: Actor) {
  const page = toId(id) ? await db.page.findUnique({ where: { id } }) : null;
  if (!page || (page.userId !== actor.id && actor.role !== "admin")) throw new HttpError(404, "Page not found");
  return page;
}

/** Where an old link of a page leads now: the page's current slug, or null. */
export async function findMovedLink(slug: string) {
  const old = await db.slugRedirect.findUnique({ where: { slug }, include: { page: { select: { shareSlug: true } } } });
  return old?.page.shareSlug ?? null;
}

/** A short suffix added to a chosen link when someone else already has it. */
const slugSuffix = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 4);

/**
 * A free link that starts with `base`. If `base` itself is free (or is one of this page's own old links), it is used
 * as typed; otherwise a few random characters are added until it is free, so the owner never hits a dead end.
 * Returns the slug and this page's old link that it reclaims, if any.
 */
async function freeSlug(base: string, pageId: string) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${slugSuffix()}`;
    const [usedByPage, usedBefore] = await Promise.all([
      db.page.findUnique({ where: { shareSlug: slug }, select: { id: true } }),
      db.slugRedirect.findUnique({ where: { slug } }),
    ]);
    const takenByOther = (usedByPage && usedByPage.id !== pageId) || (usedBefore && usedBefore.pageId !== pageId);
    if (!takenByOther) return { slug, reclaim: usedBefore && usedBefore.pageId === pageId ? usedBefore : null };
  }
  // Astronomically unlikely to get here; a long random tail is certainly free
  return { slug: `${base}-${randomSlug()}`, reclaim: null };
}

/**
 * Changes the end of a page's share link (/for/<slug>). If the chosen end is already taken, a few unique characters
 * are added instead of failing. The old link keeps working and leads to the new one, so QR codes that were already
 * printed still open the page. The final slug is returned (it may differ from what was typed).
 */
export async function changeShareSlug(id: string, actor: Actor, typed: string) {
  const page = await sharablePage(id, actor);
  const base = cleanLink(typed);
  const problem = linkProblem(base);
  if (problem) throw new HttpError(400, problem);
  if (base === page.shareSlug) return base;

  let { slug, reclaim } = await freeSlug(base, page.id);
  // The page's unique link is what stops two people taking the same one at the same instant: on that rare clash, try again
  for (let tries = 0; ; tries++) {
    try {
      await db.page.update({ where: { id: page.id }, data: { shareSlug: slug } });
      break;
    } catch (err) {
      if ((err as { code?: string }).code !== "P2002" || tries >= 4) throw err;
      ({ slug, reclaim } = await freeSlug(base, page.id));
    }
  }
  if (reclaim) await db.slugRedirect.delete({ where: { id: reclaim.id } });
  if (page.shareSlug) await db.slugRedirect.create({ data: { slug: page.shareSlug, pageId: page.id } });
  return slug;
}

/** Saves the QR card the owner (or an admin) designed, so it comes back the next time they open Share. */
export async function savePageQr(id: string, actor: Actor, design: unknown) {
  const page = await sharablePage(id, actor);
  const qr = cleanQrDesign(design);
  await db.page.update({ where: { id: page.id }, data: { qr } });
  return qr;
}

/** How many of the user's own photos they can choose from for the QR code. */
const QR_PHOTOS = 5;

/**
 * Share link and QR code for one of the user's pages. The browser draws the QR code over one of `pictures`;
 * `qrCode` is a plain one. The template's own cover comes first: the user's photos are only used if they choose one.
 */
export async function getShareInfo(id: string, actor: Actor, requestOrigin: string) {
  const page = await sharablePage(id, actor);
  const shareUrl = `${siteUrl(requestOrigin)}${sharePath(page.shareSlug)}`;
  const customizations = asObject(page.customizations);
  const cover = customizations.templateThumb;
  const { slots, media } = filledMedia(customizations);
  const photos = [...new Set([...slots, ...media].filter(isImageUrl))].filter((photo) => photo !== cover);
  const saved = page.qr ? cleanQrDesign(page.qr) : null;
  const pictures = [cover, ...photos.slice(0, QR_PHOTOS)].filter((p): p is string => typeof p === "string" && !!p);
  // A saved picture the owner uploaded here (not one of the page's photos) must still be offered
  if (saved?.picture && !pictures.includes(saved.picture)) pictures.push(saved.picture);
  return {
    shareUrl,
    qrCode: await QRCode.toDataURL(shareUrl, { width: 300, margin: 2 }),
    recipientName: page.recipientName ?? "",
    pictures,
    qr: saved,
  };
}

// ---------- Creating and saving ----------

/**
 * Loads the source template for a new page. A user may keep using a template they
 * engaged with even after the admin deletes or unpublishes it: then the browser sends
 * its own `structureSnapshot` and we skip the live-template checks.
 */
async function sourceForNewPage(templateId: string, sourceType: TemplateSourceType, customizations: JsonObject) {
  const hasClientSnapshot = hasUsableStructure(customizations.structureSnapshot);
  const template = await findSourceTemplate(templateId, sourceType);
  if (!template && !hasClientSnapshot) throw new HttpError(404, "Template not found");
  const unpublished = template && sourceType === "Template" && !template.published;
  return { template, blocked: unpublished && !hasClientSnapshot };
}

/** Starts a page that will be published by processPage(). */
export async function createPage(userId: string, input: z.output<typeof createPageSchema>) {
  const { template, blocked } = await sourceForNewPage(input.templateId, input.sourceType, input.customizations);
  if (blocked) throw new HttpError(404, "Website not found");
  const customizations = withSnapshot(input.customizations, template);
  refuseSitePage(customizations);
  return db.page.create({
    data: {
      userId,
      templateId: input.templateId,
      sourceType: input.sourceType,
      recipientName: input.recipientName || undefined,
      customizations: toJson(withTemplateMeta(customizations, template)),
      shareSlug: newShareSlug(input.recipientName),
      status: "pending",
    },
  });
}

type SitePageSettings = { eventDate: string; wishEmail?: string };
type SitePageDetails = SitePageSettings & { values: Record<string, string> };

/** Settings can only be what their control offers; photos must be web links. */
function isAllowedValue(slot: Slot, value: string) {
  if (slot.type === "image") return /^https:\/\/\S+$/i.test(value);
  if (slot.input === "song") return !value || !!parseSong(value);
  if (slot.input === "font") return isPageFont(value);
  if (slot.input === "date") return !!readFormattedDate(value);
  if (slot.input === "choice") return !!slot.options?.some((o) => o.value === value);
  return true;
}

/** Checks a page's date and wish email. */
function sitePageSettings(structure: SiteStructure, { eventDate, wishEmail }: SitePageSettings) {
  const dateProblem = eventDateProblem(eventDate);
  if (dateProblem) throw new HttpError(400, dateProblem);

  const email = hasWishForm(structure) ? wishEmail?.trim() : "";
  if (email && !z.email().safeParse(email).success) {
    throw new HttpError(400, "Enter a valid email for the wishes, or leave it empty.");
  }
  return { eventDate, wishEmail: email || null };
}

/** Checks the details and keeps only the template's own editable parts. */
function sitePageData(structure: SiteStructure, { values, ...settings }: SitePageDetails) {
  const slots: Record<string, string> = {};
  for (const slot of structure.slots) {
    const value = values[slot.id];
    if (typeof value !== "string" || value === slot.default) continue;
    if (!isAllowedValue(slot, value)) continue;
    slots[slot.id] = value.slice(0, 2000);
  }
  return { slots, ...sitePageSettings(structure, settings) };
}

/** One of the user's site pages that can still be edited. */
async function editableSitePage(id: string, userId: string) {
  const page = await ownedPage(id, userId);
  const customizations = asObject(page.customizations);
  const structure: unknown = customizations.structureSnapshot;
  if (!isSiteStructure(structure)) throw new HttpError(400, "This page can't be edited here.");
  if (!canEditPage(page)) throw new HttpError(403, "The date of this page has passed, so it can only be viewed.");
  return { page, customizations, structure };
}

/** Creates and publishes a page from a site template. The name is locked from here on. */
export async function createSitePage(
  userId: string,
  template: { id: string; structure: SiteStructure },
  { name, ...details }: SitePageDetails & { name: string },
) {
  const problem = nameProblem(name);
  if (problem) throw new HttpError(400, problem);
  const recipientName = cleanName(name);
  const { slots, eventDate, wishEmail } = sitePageData(template.structure, details);
  const source = await findSourceTemplate(template.id, "Template");
  const customizations = withTemplateMeta({ slots, structureSnapshot: template.structure, pageKind: "web" }, source);
  return db.page.create({
    data: {
      userId,
      templateId: template.id,
      sourceType: "Template",
      recipientName,
      eventDate,
      wishEmail,
      customizations: toJson(customizations),
      thumbnailUrl: pickThumbnail({ slots }, source?.thumbnailUrl),
      shareSlug: newShareSlug(recipientName),
      status: "completed",
    },
  });
}

/** Saves changes to a published site page, on the same link. Never touches its name, link or design. */
export async function updateSitePage(id: string, userId: string, details: SitePageDetails) {
  const { page, customizations, structure } = await editableSitePage(id, userId);
  const { slots, eventDate, wishEmail } = sitePageData(structure, details);
  return db.page.update({
    where: { id: page.id },
    data: {
      eventDate,
      wishEmail,
      customizations: toJson({ ...customizations, slots }),
      thumbnailUrl: pickThumbnail({ slots }, String(customizations.templateThumb ?? ""), page.thumbnailUrl),
    },
  });
}

/**
 * Saves a draft without publishing. Without `id` it creates a new draft;
 * with `id` it merges the changes into that draft.
 */
export async function saveDraft(userId: string, input: z.output<typeof saveDraftSchema>) {
  if (input.id) {
    const page = await ownedPage(input.id, userId, "Draft not found");
    if (!["draft", "pending", "failed"].includes(page.status)) {
      throw new HttpError(400, "Cannot save draft over a published page");
    }
    const template = await findSourceTemplate(page.templateId, page.sourceType);
    const merged = withSnapshot({ ...asObject(page.customizations), ...input.customizations }, template);
    refuseSitePage(merged, page);
    return db.page.update({
      where: { id: page.id },
      data: {
        customizations: toJson(merged),
        status: "draft",
        // Never wipe a saved name with an empty one
        recipientName: input.recipientName || undefined,
        thumbnailUrl: pickThumbnail(merged, template?.thumbnailUrl, page.thumbnailUrl),
      },
    });
  }

  const templateId = toId(input.templateId);
  if (!templateId) throw new HttpError(400, "templateId required for new drafts");
  const { template } = await sourceForNewPage(templateId, input.sourceType, input.customizations);
  const customizations = withTemplateMeta(withSnapshot(input.customizations, template), template);
  refuseSitePage(customizations);
  return db.page.create({
    data: {
      userId,
      templateId,
      sourceType: input.sourceType,
      recipientName: input.recipientName || undefined,
      customizations: toJson(customizations),
      shareSlug: newShareSlug(input.recipientName),
      status: "draft",
      thumbnailUrl: pickThumbnail(customizations, template?.thumbnailUrl),
    },
  });
}

/**
 * Saves the user's edits. Web pages publish right away;
 * video pages go back to "pending" and need processPage() again.
 */
export async function updatePage(id: string, userId: string, patch: JsonObject) {
  const page = await ownedPage(id, userId);
  if (page.status === "processing") throw new HttpError(400, "Cannot edit while processing");

  const template = await findSourceTemplate(page.templateId, page.sourceType);
  const before = withSnapshot(asObject(page.customizations), template);
  const merged = withSnapshot({ ...asObject(page.customizations), ...patch }, template);
  refuseSitePage(before, page);
  refuseSitePage(merged);

  if (isWebPageStructure(merged.structureSnapshot)) {
    return publishAsWebPage(page, merged, template);
  }

  const wasPublished = page.status === "completed" || page.status === "failed";
  return db.page.update({
    where: { id: page.id },
    data: {
      customizations: toJson(merged),
      status: "pending",
      ...(wasPublished && {
        videoUrl: null,
        thumbnailUrl: template?.thumbnailUrl || page.thumbnailUrl || "",
      }),
    },
  });
}

/** Saves only a page's date and wish email. Its design and details stay as they are. */
export async function updateSitePageSettings(id: string, userId: string, settings: SitePageSettings) {
  const { page, structure } = await editableSitePage(id, userId);
  return db.page.update({ where: { id: page.id }, data: sitePageSettings(structure, settings) });
}

/** Largest page design (Mongo documents are limited to 16 MB). */
const DESIGN_MAX_BYTES = 4 * 1024 * 1024;

/**
 * Saves a page's own design from the full editor (admins, on their own pages). The editor already contains the
 * page's details, so they become part of the design. The same rules apply: the name stays, and nothing
 * changes after the date.
 */
export async function updateSitePageDesign(id: string, userId: string, document: string) {
  const { page, customizations, structure: before } = await editableSitePage(id, userId);
  if (Buffer.byteLength(document) > DESIGN_MAX_BYTES) throw new HttpError(400, "The page is larger than 4 MB.");
  if (!/<body[\s>]/i.test(document)) throw new HttpError(400, "The page is missing its <body>.");
  if (showsRecipient(before.document) && !showsRecipient(document)) {
    throw new HttpError(400, "Keep the name on the page: it can't be removed.");
  }
  const structure: SiteStructure = { type: "site", document, slots: readSlots(document) };
  return db.page.update({
    where: { id: page.id },
    data: { customizations: toJson({ ...customizations, structureSnapshot: structure, slots: {} }) },
  });
}

function publishAsWebPage(page: Page, customizations: JsonObject, template: SourceTemplate) {
  return db.page.update({
    where: { id: page.id },
    data: {
      videoUrl: null,
      thumbnailUrl: pickThumbnail({ slots: customizations.slots }, template?.thumbnailUrl, page.thumbnailUrl),
      status: "completed",
      customizations: toJson({ ...customizations, pageKind: "web" }),
    },
  });
}

/** Publishes a pending page: web pages instantly, video pages after an FFmpeg render. */
export async function processPage(id: string, userId: string) {
  const page = await ownedPage(id, userId, "Video not found");
  if (page.status !== "pending") throw new HttpError(400, "Video already processed or in progress");
  await db.page.update({ where: { id: page.id }, data: { status: "processing" } });

  try {
    const template = await findSourceTemplate(page.templateId, page.sourceType);
    const customizations = withSnapshot(asObject(page.customizations), template);

    if (isWebPageStructure(customizations.structureSnapshot)) {
      return await publishAsWebPage(page, customizations, template);
    }

    const mediaUrls = filledMedia(customizations).media.map(String);
    const { secure_url } = await uploadToCloudinary(await renderVideo(mediaUrls), "generated-videos");
    return await db.page.update({
      where: { id: page.id },
      data: {
        videoUrl: secure_url,
        thumbnailUrl: videoThumbnailOf(secure_url),
        customizations: toJson({ ...customizations, pageKind: "video" }),
        status: "completed",
      },
    });
  } catch (err) {
    await db.page.update({ where: { id: page.id }, data: { status: "failed" } });
    throw err;
  }
}

export async function deletePage(id: string, userId: string) {
  const page = await ownedPage(id, userId, "Video not found");
  await db.page.delete({ where: { id: page.id } });
}
