"use client";

// Asked once before a page is created: its name can never change afterwards.

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { formatEventDate } from "@/lib/page-rules";

export function ConfirmNameDialog({
  open,
  name,
  eventDate,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  name: string;
  eventDate: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      open={open}
      danger={false}
      title={`Is “${name}” the right name?`}
      message={`The page, link and QR code will be made for ${name}. The name can't be changed later. You can edit everything else until the end of ${eventDate && formatEventDate(eventDate)}.`}
      confirmLabel="Yes, create page"
      busy={busy}
      onConfirm={onConfirm}
      onCancel={() => !busy && onCancel()}
    />
  );
}
