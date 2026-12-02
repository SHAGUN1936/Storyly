"use client";

// Opens the same share dialog the owner sees, so an admin can change any page's link and make its QR code.

import { useState } from "react";
import { ShareDialog } from "@/components/app/share-dialog";

export function AdminShareButton({ page }: { page: { id: string; title: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
      >
        Link &amp; QR
      </button>
      {open && <ShareDialog page={page} onClose={() => setOpen(false)} />}
    </>
  );
}
