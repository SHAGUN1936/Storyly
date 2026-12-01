"use client";

// Share a published page: copy its link, or download its QR code. The code is drawn over a picture: the template's
// cover, or one of the user's photos if they choose it.

import { Check, Copy, Download, QrCode, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getMyPageShareInfo } from "@/app/(app)/(user)/_actions/pages";
import { Spinner } from "@/components/ui/loader";
import { nameSlug } from "@/lib/page-rules";
import { drawPictureQr } from "@/lib/picture-qr";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

type ShareInfo = { shareUrl: string; qrCode: string; recipientName: string; pictures: string[] };

/** The QR code over one of the pictures, or the plain one (picture ""). Falls back to the plain one. */
function useQrCode(info: ShareInfo | null, picture: string) {
  const [drawn, setDrawn] = useState({ picture: "", qr: "", failed: false });
  useEffect(() => {
    if (!info || !picture || (drawn.picture === picture && drawn.qr)) return;
    let current = true;
    drawPictureQr({ url: info.shareUrl, picture, name: info.recipientName })
      .then((qr) => current && setDrawn({ picture, qr, failed: false }))
      .catch((err) => {
        console.warn("[share] showing the plain QR code", err);
        if (current) setDrawn({ picture, qr: "", failed: true });
      });
    return () => {
      current = false;
    };
  }, [info, picture, drawn.picture, drawn.qr]);

  if (!info) return { qr: "", failed: false };
  if (!picture) return { qr: info.qrCode, failed: false };
  if (drawn.picture !== picture) return { qr: "", failed: false }; // still drawing
  return { qr: drawn.qr || info.qrCode, failed: drawn.failed };
}

/** The whole link, with the recipient's name standing out. */
function ShareUrl({ url, name }: { url: string; name: string }) {
  const link = url.replace(/^https?:\/\//, "");
  const at = name ? link.lastIndexOf(`/${name}-`) + 1 : 0;
  if (!at) return <span className="min-w-0 flex-1 text-[13px] break-all text-zinc-600">{link}</span>;
  return (
    <span className="min-w-0 flex-1 text-[13px] leading-5 break-all text-zinc-500">
      {link.slice(0, at)}
      <strong className="font-semibold text-zinc-900">{name}</strong>
      {link.slice(at + name.length)}
    </span>
  );
}

export function ShareDialog({ page, onClose }: { page: { id: string; title: string }; onClose: () => void }) {
  const [info, setInfo] = useState<ShareInfo | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const picture = chosen ?? info?.pictures[0] ?? "";
  const { qr, failed } = useQrCode(info, picture);
  useScrollLock(true);

  useEffect(() => {
    getMyPageShareInfo(page.id).then((res) => (res.ok ? setInfo(res) : setError(res.message)));
  }, [page.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copy() {
    if (!info) return;
    await navigator.clipboard.writeText(info.shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
    >
      <div
        className="max-h-full w-full max-w-sm animate-fade-in overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="share-title" className="font-semibold text-zinc-900">
              Share page
            </h2>
            <p className="mt-0.5 truncate text-sm text-zinc-500">
              {info?.recipientName ? `For ${info.recipientName}` : page.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100"
          >
            <X size={18} />
          </button>
        </div>

        {error ? (
          <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : !info ? (
          <div className="flex justify-center py-16 text-zinc-500">
            <Spinner className="size-6" />
          </div>
        ) : (
          <>
            <div className="mx-auto mt-5 flex aspect-[6/7] w-full max-w-64 items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-[#fbf7ef]">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="QR code for this page" className="size-full object-contain" />
              ) : (
                <Spinner className="size-6 text-zinc-500" />
              )}
            </div>
            {info.pictures.length > 0 && (
              <fieldset className="mt-4">
                <legend className="mx-auto text-xs text-zinc-500">Picture in the QR code</legend>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  {[...info.pictures, ""].map((option, i) => (
                    <button
                      key={option || "plain"}
                      type="button"
                      aria-pressed={option === picture}
                      aria-label={!option ? "No picture" : i === 0 ? "Template cover" : `Your photo ${i}`}
                      onClick={() => setChosen(option)}
                      className={cn(
                        "flex size-11 items-center justify-center overflow-hidden rounded-xl border-2 bg-zinc-50 text-zinc-600 transition",
                        option === picture ? "border-zinc-900" : "border-transparent hover:border-zinc-300",
                      )}
                    >
                      {option ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={option} alt="" className="size-full object-cover" />
                      ) : (
                        <QrCode size={20} aria-hidden />
                      )}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {failed && (
              <p role="status" className="mt-2 text-center text-xs text-zinc-500">
                This picture can&apos;t be used, so here is the plain code.
              </p>
            )}
            <div className="mt-5 flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 pl-3">
              <ShareUrl url={info.shareUrl} name={nameSlug(info.recipientName)} />
              <button
                type="button"
                onClick={copy}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <a
              href={qr || undefined}
              aria-disabled={!qr}
              download={`${nameSlug(info.recipientName || page.title) || "page"}-qr.png`}
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-200 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
            >
              <Download size={14} aria-hidden /> Download QR code
            </a>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
