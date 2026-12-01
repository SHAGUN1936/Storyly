"use client";

// Where the simple editor is used, and how each place saves:
//
//   SimpleTemplateEditor   a template (admins)
//   NewTemplateEditor      a template that was just created: the advanced editor, or this one on small screens
//   PageDesignEditor       an admin's own page: everything on it can be changed
//   PagePartsEditor        everyone else's page, new or published: the template's editable parts

import { ArrowLeft, Globe, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { createMySitePage, saveMyPageDesign, updateMySitePage } from "@/app/(app)/(user)/_actions/pages";
import { saveTemplateDesign, setPublished } from "@/app/(app)/admin/_actions/templates";
import { ConfirmNameDialog } from "@/components/app/confirm-name-dialog";
import { PageDetailsPanel, type PageDetails } from "@/components/editor/page-details-panel";
import { TemplateDetailsForm } from "@/components/editor/settings-panel";
import { TemplateEditor, type EditorTemplate } from "@/components/editor/template-editor";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/form-controls";
import { eventDateProblem, today } from "@/lib/page-rules";
import { applySlotValues, hasWishForm, type SiteStructure } from "@/lib/site-template";
import { InlineEditor, type Edited, type SaveResult } from "./inline-editor";

const asResult = (result: { ok: boolean; message: string } | null): SaveResult =>
  result ?? { ok: false, message: "Could not save" };

export function SimpleTemplateEditor({ template }: { template: EditorTemplate }) {
  const router = useRouter();
  const [published, setShown] = useState(template.published);

  async function togglePublished() {
    try {
      await setPublished(template.id, !published);
      setShown(!published);
      toast.success(published ? "Template hidden from users" : "Template published");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <InlineEditor
      document={template.document}
      title={`Editing ${template.name}`}
      scope="all"
      workId={`template-${template.id}`}
      saveLabel="Save"
      onSave={async ({ html }) => asResult(await saveTemplateDesign(template.id, html))}
      onExit={() => router.push("/admin/templates")}
      details={<TemplateDetailsForm template={template} />}
      menu={[
        { label: published ? "Unpublish (saved design)" : "Publish (saved design)", icon: Globe, run: togglePublished },
      ]}
    />
  );
}

/** From this width on, there is room for the advanced editor's panels. */
const ADVANCED_FROM = "(min-width: 1024px)";

export function NewTemplateEditor({ template }: { template: EditorTemplate }) {
  // Decided once: turning a tablet must not close an editor with unsaved work
  const [advanced, setAdvanced] = useState<boolean | null>(null);
  useEffect(() => setAdvanced(window.matchMedia(ADVANCED_FROM).matches), []);
  if (advanced === null) return null;
  return advanced ? <TemplateEditor template={template} /> : <SimpleTemplateEditor template={template} />;
}

export function PageDesignEditor({ page, document }: { page: PageDetails; document: string }) {
  const router = useRouter();
  return (
    <InlineEditor
      document={document}
      title={`Editing the page for ${page.name}`}
      scope="all"
      workId={`page-${page.id}`}
      saveLabel="Save"
      onSave={async ({ html }) => asResult(await saveMyPageDesign(page.id, html))}
      onExit={() => router.push("/my-videos")}
      details={<PageDetailsPanel page={page} />}
    />
  );
}

type Details = { eventDate: string; wishEmail: string };

export function PagePartsEditor({
  mode,
  name,
  structure,
  initial,
  mailReady,
  onExit,
}: {
  mode: { type: "create"; templateId: string; onBack: () => void } | { type: "edit"; pageId: string };
  /** Who the page is for. It can't be changed here. */
  name: string;
  structure: SiteStructure;
  initial: Details & { values: Record<string, string> };
  /** False until the site's email login is set up. */
  mailReady: boolean;
  onExit?: () => void;
}) {
  const router = useRouter();
  const [document] = useState(() => applySlotValues(structure, initial.values, name));
  const [details, setDetails] = useState<Details>(initial);
  const [saved, setSaved] = useState<Details>(initial);
  const creating = mode.type === "create";
  // Asking "is this the right name?" answers the save that is waiting for it
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const reply = (yes: boolean) => {
    answer.current?.(yes);
    answer.current = null;
    if (!yes) setAsking(false);
  };

  async function save({ changed }: Edited): Promise<SaveResult | null> {
    const problem = eventDateProblem(details.eventDate);
    if (problem) return { ok: false, message: problem };
    const data = { ...details, values: { ...initial.values, ...changed } };
    if (mode.type === "edit") {
      const result = await updateMySitePage(mode.pageId, data);
      if (!result.ok) return result;
      setSaved(details);
      return { ok: true, message: "Saved. The changes are live on the same link." };
    }
    setAsking(true);
    const yes = await new Promise<boolean>((resolve) => (answer.current = resolve));
    if (!yes) return null;
    setBusy(true);
    const result = await createMySitePage(mode.templateId, { name, ...data }).catch(() => null);
    setBusy(false);
    setAsking(false);
    if (!result?.ok) return result ?? { ok: false, message: "Could not create the page. Please try again." };
    router.push("/my-videos?filter=published");
    return { ok: true, message: "Your page is live" };
  }

  return (
    <>
      <InlineEditor
        document={document}
        title={creating ? `New page for ${name}` : `Editing the page for ${name}`}
        scope="parts"
        slots={structure.slots}
        workId={mode.type === "edit" ? `page-parts-${mode.pageId}` : undefined}
        saveLabel={creating ? "Create my page" : "Save"}
        canAlwaysSave={creating}
        detailsChanged={details.eventDate !== saved.eventDate || details.wishEmail !== saved.wishEmail}
        onSave={save}
        onExit={onExit ?? (() => router.push("/my-videos"))}
        details={
          <PageFields
            name={name}
            details={details}
            onChange={setDetails}
            wishes={hasWishForm(structure)}
            mailReady={mailReady}
            onBack={mode.type === "create" ? mode.onBack : undefined}
          />
        }
      />
      <ConfirmNameDialog
        open={asking}
        name={name}
        eventDate={details.eventDate}
        busy={busy}
        onConfirm={() => reply(true)}
        onCancel={() => reply(false)}
      />
    </>
  );
}

/** The page's date, and where typed wishes are emailed. Saved together with the page. */
function PageFields({
  name,
  details,
  onChange,
  wishes,
  mailReady,
  onBack,
}: {
  name: string;
  details: Details;
  onChange: (details: Details) => void;
  wishes: boolean;
  mailReady: boolean;
  onBack?: () => void;
}) {
  const min = useMemo(today, []);
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium text-zinc-500">Made for</p>
        <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-zinc-900">
          {!onBack && <Lock size={14} className="shrink-0 text-zinc-500" aria-hidden />}
          <span className="min-w-0 break-words">{name}</span>
        </p>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-zinc-700 underline-offset-4 hover:underline"
          >
            <ArrowLeft size={14} aria-hidden /> Change the name (starts again)
          </button>
        )}
      </div>
      <Field label="Date of the occasion" hint="The page can be edited until this day ends.">
        <DatePicker
          label="Date of the occasion"
          value={details.eventDate}
          min={min}
          onChange={(eventDate) => onChange({ ...details, eventDate })}
        />
      </Field>
      {wishes && (
        <Field
          label="Email for wishes"
          hint="Wishes typed on the page are sent here. Never shown on the page. Leave it empty to hide the wish form."
        >
          <Input
            type="email"
            autoComplete="email"
            value={details.wishEmail}
            onChange={(e) => onChange({ ...details, wishEmail: e.target.value })}
            placeholder="you@example.com"
            maxLength={254}
          />
        </Field>
      )}
      {wishes && !mailReady && (
        <p className="rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs leading-5 text-zinc-700">
          Wishes can&apos;t be emailed yet: this site&apos;s email login isn&apos;t set up.
        </p>
      )}
    </div>
  );
}
