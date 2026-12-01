import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageDesignEditor } from "@/components/page-editor/editors";
import { requireAdmin } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { mailEnabled } from "@/lib/mail";
import { canEditPage } from "@/lib/page-rules";
import { applySlotValues, hasWishForm, isSiteStructure } from "@/lib/site-template";
import { isJsonObject } from "@/lib/structure";
import { getMyPage } from "@/server/pages";

export const metadata: Metadata = { title: "Page editor" };

// One of an admin's own published pages: everything on it can be changed. Everyone else changes its editable parts.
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
    <PageDesignEditor
      page={{
        id: page.id,
        name: page.recipientName ?? "",
        eventDate: page.eventDate ?? "",
        wishEmail: page.wishEmail ?? "",
        hasWishForm: hasWishForm(structure),
        mailReady: mailEnabled(),
      }}
      // The design with the details already filled in
      document={applySlotValues(structure, slots, page.recipientName)}
    />
  );
}
