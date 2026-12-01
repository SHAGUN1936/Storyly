import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { sharePath } from "@/config/site";
import { AppPage } from "@/components/app/app-page";
import { SitePageForm } from "@/components/app/site-page-form";
import { ButtonLink } from "@/components/ui/button";
import { Card, IconBadge } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { mailEnabled } from "@/lib/mail";
import { canEditPage, formatEventDate } from "@/lib/page-rules";
import { isSiteStructure } from "@/lib/site-template";
import { isJsonObject } from "@/lib/structure";
import { getMyPage } from "@/server/pages";

export const metadata: Metadata = { title: "Edit page" };

// Edit a published page on the same link. Once its date has passed this only explains why it is locked
// (updateSitePage() on the server refuses the changes too).
export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const page = await getMyPage((await params).id, user.id).catch((err) => {
    if (err instanceof HttpError) notFound();
    throw err;
  });

  const customizations = isJsonObject(page.customizations) ? page.customizations : {};
  const structure: unknown = customizations.structureSnapshot;
  if (!isSiteStructure(structure) || page.status !== "completed") notFound();
  // Admins edit in the full editor. Once locked they stay here, like everyone else.
  if (user.role === "admin" && canEditPage(page)) redirect(`/editor/page/${page.id}`);

  const saved = isJsonObject(customizations.slots) ? customizations.slots : {};
  const values = Object.fromEntries(
    structure.slots.map((s) => [s.id, typeof saved[s.id] === "string" ? String(saved[s.id]) : s.default]),
  );

  return (
    <AppPage
      title={page.recipientName ? `For ${page.recipientName}` : "Edit page"}
      description={page.template?.name}
      actions={
        <Link
          href="/my-videos"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft size={16} aria-hidden /> My pages
        </Link>
      }
    >
      {canEditPage(page) ? (
        <SitePageForm
          mode={{ type: "edit", pageId: page.id }}
          name={page.recipientName ?? ""}
          title={page.template?.name ?? "Your page"}
          structure={structure}
          initial={{ values, eventDate: page.eventDate ?? "", wishEmail: page.wishEmail ?? "" }}
          mailReady={mailEnabled()}
        />
      ) : (
        <Card className="mx-auto max-w-xl">
          <IconBadge>
            <Lock aria-hidden />
          </IconBadge>
          <h2 className="mt-4 font-semibold text-zinc-900">This page can only be viewed</h2>
          <p className="mt-1 mb-5 text-sm leading-6 text-zinc-600">
            {page.eventDate
              ? `Its date, ${formatEventDate(page.eventDate)}, has passed, so it can't be edited any more. The link and QR code still work.`
              : "It was made before pages had a date, so it can't be edited. The link and QR code still work."}
          </p>
          <ButtonLink href={sharePath(page.shareSlug)}>View page</ButtonLink>
        </Card>
      )}
    </AppPage>
  );
}
