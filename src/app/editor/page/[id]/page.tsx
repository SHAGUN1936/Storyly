import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TemplateEditor } from "@/components/editor/template-editor";
import { requireAdmin } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { mailEnabled } from "@/lib/mail";
import { canEditPage } from "@/lib/page-rules";
import { applySlotValues, hasWishForm, isSiteStructure } from "@/lib/site-template";
import { isJsonObject } from "@/lib/structure";
import { getMyPage } from "@/server/pages";

export const metadata: Metadata = { title: "Page editor" };

// The full editor for one of an admin's own published pages. Everyone else uses the simple form.
export default async function PageEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const page = await getMyPage((await params).id, admin.id).catch((err) => {
    if (err instanceof HttpError) notFound();
    throw err;
  });
  const customizations = isJsonObject(page.customizations) ? page.customizations : {};
  const structure: unknown = customizations.structureSnapshot;
  if (!isSiteStructure(structure)) notFound();
  // That screen explains why the page is locked
  if (!canEditPage(page)) redirect(`/my-videos/${page.id}/edit`);

  const slots = isJsonObject(customizations.slots) ? customizations.slots : {};
  return (
    <TemplateEditor
      page={{
        id: page.id,
        name: page.recipientName ?? "",
        eventDate: page.eventDate ?? "",
        wishEmail: page.wishEmail ?? "",
        hasWishForm: hasWishForm(structure),
        mailReady: mailEnabled(),
      }}
      template={{
        id: page.templateId,
        name: page.recipientName ? `For ${page.recipientName}` : "Your page",
        category: "",
        description: "",
        thumbnailUrl: "",
        published: true,
        // The design with the details already filled in
        document: applySlotValues(structure, slots, page.recipientName),
      }}
    />
  );
}
