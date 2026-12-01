"use client";

// Previewing and using a template, in popups over the page that lists the templates:
//   Preview   the template on every device, full screen
//   Use       who it is for (becomes the link and QR code) and its date, then
//               users fill in the details with a live preview (SitePageForm);
//               admins confirm the name and go straight to the full editor
//
//   const { open, popup } = useTemplatePopup(template, signedIn);
//   <button onClick={() => open("preview")}>Preview</button> … {popup}
// Put {popup} outside anything that reacts to the mouse (<Tilt>, links): React events pass through portals.

import { Clock, PenLine, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createMySitePage } from "@/app/(app)/(user)/_actions/pages";
import { openTemplate, type OpenedTemplate } from "@/app/(app)/(user)/_actions/templates";
import { ConfirmNameDialog } from "@/components/app/confirm-name-dialog";
import { PreviewDialog } from "@/components/app/live-preview";
import { SitePageForm } from "@/components/app/site-page-form";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/form-controls";
import { Spinner } from "@/components/ui/loader";
import { RECIPIENT_MAX } from "@/lib/constants";
import { cleanName, eventDateProblem, nameProblem, nameSlug, today } from "@/lib/page-rules";
import type { SiteStructure } from "@/lib/site-template";
import type { TemplateCardData } from "@/lib/template-card";
import { useScrollLock } from "@/lib/use-scroll-lock";

type Step = "preview" | "use";

export function useTemplatePopup(template: TemplateCardData, signedIn: boolean) {
  const router = useRouter();
  const [step, setStep] = useState<Step | null>(null);
  const close = useCallback(() => setStep(null), []);
  const open = (next: Step) => {
    if (next === "use" && !signedIn) router.push("/signup");
    else setStep(next);
  };
  return {
    open,
    popup: step && <TemplatePopup template={template} start={step} signedIn={signedIn} onClose={close} />,
  };
}

export function TemplatePopup({
  template,
  start,
  signedIn,
  onClose,
}: {
  template: TemplateCardData;
  start: Step;
  signedIn: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(start);
  const [loaded, setLoaded] = useState<OpenedTemplate | null>(null);
  const [problem, setProblem] = useState("");
  useScrollLock(true);

  useEffect(() => {
    let current = true;
    openTemplate(template.id, template.sourceType)
      .then((result) => {
        if (!current) return;
        if (result.ok) setLoaded(result);
        else setProblem(result.message);
      })
      .catch(() => current && setProblem("Could not open the template. Check your internet and try again."));
    return () => {
      current = false;
    };
  }, [template.id, template.sourceType]);

  // Focus goes back to the button that opened the popup
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    return () => before?.focus?.({ preventScroll: true });
  }, []);

  if (!loaded) {
    return (
      <Popup title={template.name} onClose={onClose}>
        {problem ? (
          <p role="alert" className="text-sm leading-6 text-zinc-700">
            {problem}
          </p>
        ) : (
          <p role="status" className="flex items-center gap-3 py-6 text-sm text-zinc-600">
            <Spinner className="size-4" /> Opening the template…
          </p>
        )}
      </Popup>
    );
  }

  if (!loaded.structure) {
    return (
      <Popup title={template.name} onClose={onClose}>
        {template.previewVideoUrl ? (
          <video src={template.previewVideoUrl} controls playsInline className="mb-5 w-full rounded-xl bg-black" />
        ) : (
          template.thumbnailUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={template.thumbnailUrl} alt="" className="mb-5 max-h-[50vh] w-full rounded-xl object-contain" />
          )
        )}
        <p className="flex gap-2.5 text-sm leading-6 text-zinc-600">
          <Clock size={17} className="mt-0.5 shrink-0" aria-hidden />
          This template can&apos;t be personalised yet. You will be able to use it soon.
        </p>
      </Popup>
    );
  }

  if (step === "preview") {
    return (
      <TemplatePreview
        name={template.name}
        structure={loaded.structure}
        onUse={() => (signedIn ? setStep("use") : router.push("/signup"))}
        onClose={onClose}
      />
    );
  }
  return <UseTemplate template={template} {...loaded} structure={loaded.structure} onClose={onClose} />;
}

function TemplatePreview({
  name,
  structure,
  onUse,
  onClose,
}: {
  name: string;
  structure: SiteStructure;
  onUse: () => void;
  onClose: () => void;
}) {
  const values = useDefaults(structure);
  return (
    <PreviewDialog
      structure={structure}
      values={values}
      title={`Preview of ${name}`}
      onClose={onClose}
      action={
        <Button icon={<PenLine size={16} />} onClick={onUse}>
          Use template
        </Button>
      }
    />
  );
}

const useDefaults = (structure: SiteStructure) =>
  useMemo(() => Object.fromEntries(structure.slots.map((s) => [s.id, s.default])), [structure]);

function UseTemplate({
  template,
  structure,
  shareBase,
  mailReady,
  fullEditor,
  onClose,
}: OpenedTemplate & { template: TemplateCardData; structure: SiteStructure; onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<"name" | "details">("name");
  const [name, setName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [creating, setCreating] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const defaults = useDefaults(structure);
  const slug = nameSlug(name);

  async function createAndOpenEditor() {
    setCreating(true);
    const result = await createMySitePage(template.id, { name, eventDate, values: {} });
    // Stays busy while the editor opens, so a second click can't create another page
    if (result.ok) return router.push(`/editor/page/${result.id}`);
    setCreating(false);
    setConfirming(false);
    setError(result.message);
  }

  if (step === "details") {
    return (
      <>
        {/* Escape doesn't close this one: it would throw away everything typed */}
        <Popup wide title={template.name} onClose={() => setLeaving(true)}>
          <SitePageForm
            mode={{ type: "create", templateId: template.id, onBack: () => setStep("name") }}
            name={cleanName(name)}
            title={template.name}
            structure={structure}
            initial={{ values: defaults, eventDate, wishEmail: "" }}
            mailReady={mailReady}
          />
        </Popup>
        <ConfirmDialog
          open={leaving}
          title="Close without creating the page?"
          message="What you filled in here will be lost."
          confirmLabel="Close"
          onCancel={() => setLeaving(false)}
          onConfirm={onClose}
        />
      </>
    );
  }

  return (
    <Popup title={`Use ${template.name}`} onClose={onClose} locked={confirming}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const found = nameProblem(name) ?? eventDateProblem(eventDate);
          setError(found ?? "");
          if (found) return;
          if (fullEditor) setConfirming(true);
          else setStep("details");
        }}
      >
        <p className="text-sm leading-6 text-zinc-600">
          The page, its link and its QR code are made for this name. It can&apos;t be changed once the page is created.
        </p>
        <div className="mt-5 space-y-5">
          <Field label="Their name">
            <Input
              autoFocus
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={RECIPIENT_MAX}
            />
          </Field>
          <Field
            label="Date of the occasion"
            hint="You can edit the other details until this day ends. After that the page can only be viewed."
          >
            <DatePicker label="Date of the occasion" value={eventDate} min={today()} onChange={setEventDate} />
          </Field>
          <div>
            <p className="text-sm font-medium text-zinc-800">Link</p>
            <p className="mt-1 text-sm break-all text-zinc-600">
              {shareBase}
              {slug && <span className="font-semibold text-zinc-900">{slug}-</span>}
              <span className="text-zinc-400">••••••••••••</span>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              The dots become a random code, so nobody can guess the link.
              {!slug && cleanName(name) && " Names show in links in English letters only."}
            </p>
          </div>
        </div>
        {error && (
          <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Continue</Button>
        </div>
      </form>
      <ConfirmNameDialog
        open={confirming}
        name={cleanName(name)}
        eventDate={eventDate}
        busy={creating}
        onConfirm={createAndOpenEditor}
        onCancel={() => setConfirming(false)}
      />
    </Popup>
  );
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]';

/** A dialog box, or (wide) a full-screen one with room for a form and its preview. */
function Popup({
  title,
  wide,
  locked,
  onClose,
  children,
}: {
  title: string;
  wide?: boolean;
  /** Another dialog is open on top, so Escape and clicks outside belong to that one. */
  locked?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true });
  }, []);

  return createPortal(
    <div
      className={`fixed inset-0 z-[80] flex bg-zinc-950/50 ${wide ? "" : "items-end justify-center sm:items-center sm:p-4"}`}
      onPointerDown={(e) => {
        // With the calendar open, a click outside only closes the calendar
        const calendar = document.querySelector('[role="grid"], [data-popover]');
        if (e.target === e.currentTarget && !wide && !locked && !calendar) onClose();
      }}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={(e) => {
          // The calendar and other dialogs are portals: their keys arrive here too, but are not for this box
          if (!box.current?.contains(e.target as Node)) return;
          if (e.key === "Escape" && !wide && !locked) onClose();
          if (e.key !== "Tab") return;
          const stops = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent);
          const [first, last] = [stops[0], stops[stops.length - 1]];
          const leaving = e.shiftKey ? [first, box.current] : [last];
          if (!leaving.includes(document.activeElement as HTMLElement)) return;
          e.preventDefault();
          (e.shiftKey ? last : first)?.focus();
        }}
        className={
          wide
            ? "flex w-full flex-col bg-zinc-50 outline-hidden"
            : "flex max-h-[92dvh] w-full max-w-lg animate-fade-in flex-col rounded-t-3xl bg-white shadow-2xl outline-hidden sm:rounded-3xl"
        }
      >
        <div
          className={`flex shrink-0 items-center justify-between gap-3 ${wide ? "border-b border-zinc-200 bg-white px-4 py-3 sm:px-6" : "px-6 pt-5"}`}
        >
          <h2 id={titleId} className="min-w-0 truncate text-lg font-semibold text-zinc-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            aria-label="Close"
            className="-mr-2 flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className={wide ? "min-h-0 flex-1 overflow-y-auto overscroll-contain" : "overflow-y-auto p-6 pt-3"}>
          {wide ? <div className="mx-auto max-w-7xl p-4 sm:p-6">{children}</div> : children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
