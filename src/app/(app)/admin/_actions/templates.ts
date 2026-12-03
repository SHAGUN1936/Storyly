"use server";

// Admin → Templates: create from scratch, the editor's save actions, category, copy, publish/unpublish, delete.

import { redirect } from "next/navigation";
import { z } from "zod";
import { failure, refreshPages, success, type ActionState } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { TEMPLATE_CATEGORIES } from "@/lib/constants";
import { buildStoryDocument, MAX_NEW_PAGES, STORY_STYLES } from "@/lib/editor/new-story";
import { PAGE_MODES } from "@/lib/editor/story";
import { toFriendlyError } from "@/lib/http";
import { readSlots } from "@/lib/site-template";
import { toId } from "@/lib/utils";
import {
  createSiteTemplate,
  deleteTemplate,
  duplicateTemplate,
  setTemplateCategory,
  setTemplatePublished,
  updateSiteTemplateDetails,
  updateSiteTemplateDocument,
} from "@/server/templates";

const storySchema = z.object({
  name: z.string().trim().min(1, "Give the template a name").max(60),
  style: z.string(),
  mode: z.enum(PAGE_MODES.map((m) => m.value)),
  theme: z.string().max(20),
  music: z.boolean(),
  pages: z
    .array(z.object({ layout: z.string().max(20), name: z.string().max(40) }))
    .min(1, "Add at least one page")
    .max(MAX_NEW_PAGES, `A template can start with up to ${MAX_NEW_PAGES} pages`),
});

/** A new draft built from scratch: the chosen style and pages. The editor opens it next. */
export async function createStoryTemplate(
  input: z.input<typeof storySchema>,
): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const admin = await requireAdmin();
  const parsed = storySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the form" };
  const style = STORY_STYLES.find((s) => s.id === parsed.data.style) ?? STORY_STYLES[0];
  try {
    const document = buildStoryDocument(parsed.data);
    const template = await createSiteTemplate(
      {
        name: parsed.data.name,
        category: style.category,
        description: style.hint,
        structure: { type: "site", document, slots: readSlots(document) },
      },
      admin.id,
    );
    refreshPages();
    return { ok: true, id: template.id };
  } catch (err) {
    return { ok: false, message: toFriendlyError(err).message };
  }
}

export async function changeCategory(id: string, category: string) {
  await requireAdmin();
  const parsed = z.enum(TEMPLATE_CATEGORIES).safeParse(category);
  if (!parsed.success || !toId(id)) return { ok: false, message: "Pick a category" };
  await setTemplateCategory(id, parsed.data);
  refreshPages();
  return { ok: true, message: `Moved to ${parsed.data}` };
}

/** A draft copy, to start a new template from. */
export async function copyTemplate(id: string) {
  const admin = await requireAdmin();
  if (!toId(id)) return;
  await duplicateTemplate(id, admin.id);
  refreshPages();
}

const detailsSchema = z.object({
  name: z.string().trim().min(1, "Give the template a name").max(60),
  category: z.enum(TEMPLATE_CATEGORIES, "Pick a category"),
  description: z.string().trim().max(300).default(""),
});

/** Name, category, description and thumbnail (editor → Settings). */
export async function saveTemplateDetails(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = detailsSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Please check the form");
  const thumbnail = formData.get("thumbnail");
  try {
    await updateSiteTemplateDetails(id, parsed.data, thumbnail instanceof File && thumbnail.size ? thumbnail : null);
  } catch (err) {
    return failure(toFriendlyError(err).message);
  }
  refreshPages();
  return success("Details saved");
}

/** The page designed in the editor (the full HTML document). */
export async function saveTemplateDesign(id: string, document: string): Promise<ActionState> {
  await requireAdmin();
  try {
    await updateSiteTemplateDocument(id, document);
  } catch (err) {
    return failure(toFriendlyError(err).message);
  }
  refreshPages();
  return success("Design saved");
}

export async function setPublished(id: string, published: boolean) {
  await requireAdmin();
  await setTemplatePublished(id, published);
  refreshPages();
}

export async function removeTemplate(id: string) {
  await requireAdmin();
  await deleteTemplate(id);
  refreshPages();
  redirect("/admin/templates");
}
