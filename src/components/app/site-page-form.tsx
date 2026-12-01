"use client";

// The details of a page made from a site template: one field per editable part, with a live preview beside it.
// Creates a new page (after confirming the name) or edits a published one on the same link.
// Photos and videos upload straight away. The name is never editable here.

import { ArrowLeft, ChevronDown, Eye, ImagePlus, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { createMySitePage, updateMySitePage } from "@/app/(app)/(user)/_actions/pages";
import { ConfirmNameDialog } from "@/components/app/confirm-name-dialog";
import { LivePreview, PreviewDialog } from "@/components/app/live-preview";
import { SettingInput } from "@/components/app/setting-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input, Textarea } from "@/components/ui/form-controls";
import { Spinner } from "@/components/ui/loader";
import { eventDateProblem, today } from "@/lib/page-rules";
import { hasWishForm, isVideoUrl, type SiteStructure, type Slot } from "@/lib/site-template";

type Details = { values: Record<string, string>; eventDate: string; wishEmail: string };

export function SitePageForm({
  mode,
  name,
  title,
  structure,
  initial,
  mailReady,
}: {
  mode: { type: "create"; templateId: string; onBack: () => void } | { type: "edit"; pageId: string };
  /** Who the page is for. */
  name: string;
  title: string;
  structure: SiteStructure;
  initial: Details;
  /** False until the site's email login is set up. */
  mailReady: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial.values);
  const [eventDate, setEventDate] = useState(initial.eventDate);
  const [confirming, setConfirming] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [wishEmail, setWishEmail] = useState(initial.wishEmail);
  const [previewing, setPreviewing] = useState(false);
  const closePreview = useCallback(() => setPreviewing(false), []);
  const previewTitle = `Preview of ${title}`;

  // Fields grouped by the part of the page they belong to, in page order
  const groups = useMemo(() => {
    const byName = new Map<string, Slot[]>();
    for (const slot of structure.slots) {
      const name = slot.group ?? "Details";
      byName.set(name, [...(byName.get(name) ?? []), slot]);
    }
    return [...byName];
  }, [structure]);

  const set = (id: string, value: string) => setValues((v) => ({ ...v, [id]: value }));

  async function uploadImage(id: string, file: File | undefined) {
    if (!file) return;
    setUploading(id);
    try {
      const form = new FormData();
      form.append("media", file);
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = (await res.json()) as { url?: string; message?: string };
      if (!res.ok || !data.url) throw new Error(data.message || "Upload failed");
      set(id, data.url);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(null);
    }
  }

  function submit() {
    const problem = eventDateProblem(eventDate);
    setError(problem ?? "");
    if (problem) return;
    if (mode.type === "create") setConfirming(true);
    else void save();
  }

  async function save() {
    setSaving(true);
    const data = { values, eventDate, wishEmail };
    const result =
      mode.type === "create"
        ? await createMySitePage(mode.templateId, { name, ...data })
        : await updateMySitePage(mode.pageId, data);
    setSaving(false);
    setConfirming(false);
    if (!result.ok) return setError(result.message);
    if (mode.type === "edit") {
      toast.success("Saved. The changes are live on the same link.");
      return;
    }
    toast.success("Your page is live");
    router.push("/my-videos?filter=published");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-6">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-zinc-500">Made for</p>
              <p className="text-lg font-semibold break-words text-zinc-900">{name}</p>
            </div>
            {mode.type === "create" ? (
              <Button variant="secondary" size="sm" icon={<ArrowLeft size={14} />} onClick={mode.onBack}>
                Change
              </Button>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-sm text-zinc-500">
                <Lock size={14} aria-hidden /> Locked
              </span>
            )}
          </div>
          <Field
            label="Date of the occasion"
            hint="You can edit the details until this day ends. After that the page can only be viewed."
            className="mt-5"
          >
            <DatePicker label="Date of the occasion" value={eventDate} min={today()} onChange={setEventDate} />
          </Field>
        </Card>

        {hasWishForm(structure) && (
          <Card>
            <h2 className="font-semibold text-zinc-900">Get their wish by email</h2>
            <Field
              label="Your email"
              hint="They type a wish on the page and it is emailed here. Never shown on the page. Leave it empty to hide the wish form."
              className="mt-4"
            >
              <Input
                type="email"
                autoComplete="email"
                value={wishEmail}
                onChange={(e) => setWishEmail(e.target.value)}
                placeholder="you@example.com"
                maxLength={254}
              />
            </Field>
            {!mailReady && (
              <p className="mt-3 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
                Wishes can&apos;t be emailed yet: this site&apos;s email login (SMTP_USER and SMTP_PASS) isn&apos;t set
                up.
              </p>
            )}
          </Card>
        )}

        {structure.slots.length > 0 && (
          <Card>
            <h2 className="font-semibold text-zinc-900">Personalise</h2>
            <div className="mt-3 divide-y divide-zinc-200">
              {groups.map(([name, slots], i) => (
                <details key={name} open={i === 0} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-semibold text-zinc-900 [&::-webkit-details-marker]:hidden">
                    {name}
                    <ChevronDown
                      size={16}
                      className="shrink-0 text-zinc-500 transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <div className="space-y-5 pt-1 pb-5">
                    {slots.map((slot) =>
                      slot.type === "image" ? (
                        <div key={slot.id}>
                          <p className="mb-1.5 text-sm font-medium text-zinc-800">{slot.label}</p>
                          <div className="flex items-center gap-3">
                            {isVideoUrl(values[slot.id]) ? (
                              <video
                                src={values[slot.id]}
                                muted
                                playsInline
                                preload="metadata"
                                className="size-16 rounded-lg border border-zinc-200 object-cover"
                              />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={values[slot.id]}
                                alt=""
                                className="size-16 rounded-lg border border-zinc-200 object-cover"
                              />
                            )}
                            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50">
                              {uploading === slot.id ? (
                                <Spinner className="size-3.5" />
                              ) : (
                                <ImagePlus size={15} aria-hidden />
                              )}
                              {slot.video ? "Photo or video" : "Replace photo"}
                              <input
                                type="file"
                                accept={slot.video ? "image/*,video/mp4,video/quicktime,video/webm" : "image/*"}
                                className="sr-only"
                                disabled={uploading !== null}
                                onChange={(e) => uploadImage(slot.id, e.target.files?.[0])}
                              />
                            </label>
                          </div>
                        </div>
                      ) : slot.input ? (
                        <div key={slot.id}>
                          <p className="mb-1.5 text-sm font-medium text-zinc-800">{slot.label}</p>
                          <SettingInput slot={slot} value={values[slot.id]} onChange={(v) => set(slot.id, v)} />
                        </div>
                      ) : (
                        <Field key={slot.id} label={slot.label}>
                          {slot.default.length > 80 ? (
                            <Textarea value={values[slot.id]} onChange={(e) => set(slot.id, e.target.value)} rows={3} />
                          ) : (
                            <Input value={values[slot.id]} onChange={(e) => set(slot.id, e.target.value)} />
                          )}
                        </Field>
                      ),
                    )}
                  </div>
                </details>
              ))}
            </div>
          </Card>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {/* Stays in reach on phones, where the side preview is hidden */}
        <div className="sticky bottom-3 z-10 grid grid-cols-2 gap-2 rounded-2xl border border-zinc-200 bg-white p-2 shadow-lg">
          <Button size="lg" variant="secondary" icon={<Eye size={17} />} onClick={() => setPreviewing(true)}>
            Preview
          </Button>
          <Button
            size="lg"
            loading={saving}
            loadingLabel={mode.type === "create" ? "Publishing…" : "Saving…"}
            disabled={uploading !== null}
            onClick={submit}
          >
            {mode.type === "create" ? "Create my page" : "Save changes"}
          </Button>
        </div>
      </div>

      <div className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <p className="mb-2 text-sm font-medium text-zinc-700">Live preview</p>
        {!previewing && (
          <LivePreview structure={structure} values={values} name={name} title={previewTitle} className="h-[80vh]" />
        )}
      </div>

      <ConfirmNameDialog
        open={confirming}
        name={name}
        eventDate={eventDate}
        busy={saving}
        onConfirm={save}
        onCancel={() => setConfirming(false)}
      />

      {previewing && (
        <PreviewDialog structure={structure} values={values} name={name} title={previewTitle} onClose={closePreview} />
      )}
    </div>
  );
}
