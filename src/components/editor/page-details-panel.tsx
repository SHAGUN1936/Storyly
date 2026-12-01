"use client";

// Details of the page being edited: its locked name, its date and where typed wishes are emailed.
// Saved on its own, apart from the design.

import { Lock } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { updateMyPageSettings } from "@/app/(app)/(user)/_actions/pages";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, Input } from "@/components/ui/form-controls";
import { today } from "@/lib/page-rules";
import { PanelSection } from "./controls";

export type PageDetails = {
  id: string;
  name: string;
  eventDate: string;
  wishEmail: string;
  /** The page has a form for typing a wish. */
  hasWishForm: boolean;
  /** False until the site's email login is set up. */
  mailReady: boolean;
};

export function PageDetailsPanel({ page }: { page: PageDetails }) {
  const [eventDate, setEventDate] = useState(page.eventDate);
  const [wishEmail, setWishEmail] = useState(page.wishEmail);
  const [saving, startSaving] = useTransition();
  const changed = eventDate !== page.eventDate || wishEmail.trim() !== page.wishEmail;

  const save = () =>
    startSaving(async () => {
      const result = await updateMyPageSettings(page.id, { eventDate, wishEmail });
      if (result?.ok) toast.success(result.message);
      else toast.error(result?.message ?? "Could not save");
    });

  return (
    <PanelSection title="Page details">
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div>
          <p className="text-sm font-medium text-zinc-800">Made for</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-900">
            <Lock size={14} className="shrink-0 text-zinc-500" aria-hidden />
            <span className="min-w-0 font-semibold break-words">{page.name}</span>
          </p>
          <p className="mt-1 text-xs leading-5 text-zinc-500">The name, link and QR code can&apos;t be changed.</p>
        </div>

        <Field
          label="Date of the occasion"
          hint="The page can be edited until this day ends. After that it can only be viewed."
        >
          <DatePicker label="Date of the occasion" value={eventDate} min={today()} onChange={setEventDate} />
        </Field>

        {page.hasWishForm && (
          <div className="space-y-2">
            <Field
              label="Email for wishes"
              hint="Wishes typed on the page are sent here. Never shown on the page. Leave it empty to hide the wish form."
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
            {!page.mailReady && (
              <p className="rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs leading-5 text-zinc-700">
                Wishes can&apos;t be emailed yet: SMTP_USER and SMTP_PASS aren&apos;t set up.
              </p>
            )}
          </div>
        )}

        <Button type="submit" className="w-full" disabled={!changed} loading={saving} loadingLabel="Saving…">
          Save details
        </Button>
      </form>
    </PanelSection>
  );
}
