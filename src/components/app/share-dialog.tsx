"use client";

// Share a published page: copy its link, or download its QR code. The code is drawn over a picture: the template's
// cover, or one of the user's photos if they choose it. The owner (or an admin) can also change the end of the link,
// and the QR code's colour and the two lines of text under it. Old links keep leading to the page.

import { Check, Copy, Download, ImagePlus, Pencil, QrCode, X } from "lucide-react";
import QRCode from "qrcode";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { changeMyPageLink, getMyPageShareInfo, saveMyPageQr } from "@/app/(app)/(user)/_actions/pages";
import { Spinner } from "@/components/ui/loader";
import { cleanLink, LINK_MAX, linkProblem, nameSlug, type QrDesign } from "@/lib/page-rules";
import { drawPictureQr, type QrLook } from "@/lib/picture-qr";
import { uploadFile } from "@/lib/upload";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

type ShareInfo = {
  shareUrl: string;
  qrCode: string;
  recipientName: string;
  pictures: string[];
  qr?: QrDesign | null;
};

/** Dark enough to scan on the light card. "" takes the colour from the picture. */
const INKS = [
  { value: "", label: "From the picture" },
  { value: "#18181b", label: "Black" },
  { value: "#1e3a8a", label: "Blue" },
  { value: "#7f1d1d", label: "Maroon" },
  { value: "#14532d", label: "Green" },
  { value: "#4c1d95", label: "Purple" },
  { value: "#7c2d12", label: "Brown" },
];
const TEXT_MAX = 40;

/** The QR code over one of the pictures, or the plain one (picture ""). Falls back to the plain one. */
function useQrCode(info: ShareInfo | null, picture: string, look: QrLook) {
  const [drawn, setDrawn] = useState({ key: "", qr: "", failed: false });
  const key = info ? JSON.stringify([info.shareUrl, picture, look]) : "";

  useEffect(() => {
    if (!info || drawn.key === key) return;
    let current = true;
    const draw = picture
      ? drawPictureQr({ url: info.shareUrl, picture, name: info.recipientName, look })
      : look.ink
        ? QRCode.toDataURL(info.shareUrl, { width: 600, margin: 2, color: { dark: look.ink, light: "#ffffff" } })
        : Promise.resolve(info.qrCode);
    draw
      .then((qr) => current && setDrawn({ key, qr, failed: false }))
      .catch((err) => {
        console.warn("[share] showing the plain QR code", err);
        if (current) setDrawn({ key, qr: "", failed: true });
      });
    return () => {
      current = false;
    };
  }, [info, picture, look, key, drawn.key]);

  if (!info) return { qr: "", failed: false };
  if (drawn.key !== key) return { qr: drawn.qr, failed: false }; // still drawing: keep the last one on screen
  return { qr: drawn.qr || info.qrCode, failed: drawn.failed };
}

/** The whole link, with the recipient's name standing out. */
function ShareUrl({ url, name }: { url: string; name: string }) {
  const link = url.replace(/^https?:\/\//, "");
  const at = name ? link.lastIndexOf(`/${name}`) + 1 : 0;
  if (!at) return <span className="min-w-0 flex-1 text-[13px] break-all text-zinc-600">{link}</span>;
  return (
    <span className="min-w-0 flex-1 text-[13px] leading-5 break-all text-zinc-500">
      {link.slice(0, at)}
      <strong className="font-semibold text-zinc-900">{name}</strong>
      {link.slice(at + name.length)}
    </span>
  );
}

/** Lets the owner choose the end of the link. */
function LinkEditor({
  pageId,
  shareUrl,
  onSaved,
  onCancel,
}: {
  pageId: string;
  shareUrl: string;
  onSaved: (info: ShareInfo) => void;
  onCancel: () => void;
}) {
  const at = shareUrl.lastIndexOf("/") + 1;
  const [text, setText] = useState(shareUrl.slice(at));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const link = cleanLink(text);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const problem = linkProblem(link);
    if (problem) return setError(problem);
    setSaving(true);
    const res = await changeMyPageLink(pageId, link);
    setSaving(false);
    if (res.ok) onSaved(res);
    else setError(res.message);
  }

  return (
    <form onSubmit={save} className="mt-5 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
      <label htmlFor="share-link" className="text-xs font-medium text-zinc-700">
        Your link
      </label>
      <div className="mt-1.5 flex items-center overflow-hidden rounded-md border border-zinc-300 bg-white focus-within:border-zinc-900">
        <span className="max-w-[45%] shrink-0 truncate pl-2.5 text-[13px] text-zinc-400">
          {shareUrl.slice(0, at).replace(/^https?:\/\//, "")}
        </span>
        <input
          id="share-link"
          value={text}
          maxLength={LINK_MAX + 10}
          autoFocus
          spellCheck={false}
          autoCapitalize="none"
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          className="h-9 min-w-0 flex-1 bg-transparent pr-2.5 text-[13px] text-zinc-900 outline-none"
        />
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      ) : (
        <p className="mt-1.5 text-xs text-zinc-500">
          {link && link !== text ? `Saved as “${link}”. ` : ""}
          If this link is taken, a few characters are added to keep it unique. The old link and QR codes you already
          shared will still open this page. Short links are easier for strangers to guess.
        </p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-8 rounded-md px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {saving && <Spinner className="size-3.5" />} Save link
        </button>
      </div>
    </form>
  );
}

export function ShareDialog({ page, onClose }: { page: { id: string; title: string }; onClose: () => void }) {
  const [info, setInfo] = useState<ShareInfo | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [editingLink, setEditingLink] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [ink, setInk] = useState("");
  const [title, setTitle] = useState<string | null>(null);
  const [caption, setCaption] = useState("Scan to open");
  // Photos the owner uploads here, just for the QR card (not saved to the page)
  const [uploaded, setUploaded] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [saveError, setSaveError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const picture = chosen ?? info?.pictures[0] ?? "";
  const defaultTitle = info?.recipientName ? `For ${info.recipientName}` : "";
  // Typing shouldn't redraw the whole code on every key
  const typed = useMemo<QrLook>(
    () => ({ ink, title: title ?? defaultTitle, caption }),
    [ink, title, defaultTitle, caption],
  );
  const look = useDeferredValue(typed);
  const { qr, failed } = useQrCode(info, picture, look);
  useScrollLock(true);

  useEffect(() => {
    getMyPageShareInfo(page.id).then((res) => {
      if (!res.ok) return setError(res.message);
      setInfo(res);
      // Bring back the design the owner saved last time
      if (res.qr) {
        setChosen(res.qr.picture);
        setInk(res.qr.ink);
        setTitle(res.qr.title);
        setCaption(res.qr.caption);
      }
    });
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

  // "Saved" shouldn't linger once the design is touched again
  useEffect(() => {
    setSaveState("idle");
    setSaveError("");
  }, [picture, ink, title, caption]);

  async function saveDesign() {
    setSaveState("saving");
    setSaveError("");
    const design: QrDesign = { picture, ink, title: title ?? defaultTitle, caption };
    const res = await saveMyPageQr(page.id, design);
    if (res.ok) setSaveState("saved");
    else {
      setSaveState("idle");
      setSaveError(res.message);
    }
  }

  async function addPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so choosing the same file again still fires
    if (!file) return;
    if (!file.type.startsWith("image/")) return setUploadError("Please choose a photo.");
    setUploadError("");
    setUploading(true);
    try {
      const url = await uploadFile(file);
      setUploaded((list) => [...list, url]);
      setChosen(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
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
            <fieldset className="mt-4">
              <legend className="mx-auto text-xs text-zinc-500">Picture in the QR code</legend>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {[
                  ...info.pictures.map((src, i) => ({ src, label: i === 0 ? "Template cover" : `Your photo ${i}` })),
                  ...uploaded.map((src, i) => ({ src, label: `Uploaded photo ${i + 1}` })),
                  { src: "", label: "No picture" },
                ].map((option) => (
                  <button
                    key={option.src || "plain"}
                    type="button"
                    aria-pressed={option.src === picture}
                    aria-label={option.label}
                    onClick={() => setChosen(option.src)}
                    className={cn(
                      "flex size-11 items-center justify-center overflow-hidden rounded-xl border-2 bg-zinc-50 text-zinc-600 transition",
                      option.src === picture ? "border-zinc-900" : "border-transparent hover:border-zinc-300",
                    )}
                  >
                    {option.src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={option.src} alt="" className="size-full object-cover" />
                    ) : (
                      <QrCode size={20} aria-hidden />
                    )}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={uploading}
                  aria-label="Upload a photo"
                  className="flex size-11 items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 text-zinc-500 transition hover:border-zinc-400 hover:text-zinc-700 disabled:opacity-60"
                >
                  {uploading ? <Spinner className="size-4" /> : <ImagePlus size={18} aria-hidden />}
                </button>
                <input ref={fileInput} type="file" accept="image/*" hidden onChange={addPhoto} />
              </div>
              {uploadError && (
                <p role="alert" className="mt-2 text-center text-xs text-red-600">
                  {uploadError}
                </p>
              )}
            </fieldset>
            <fieldset className="mt-4">
              <legend className="mx-auto text-xs text-zinc-500">Colour</legend>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {INKS.map((option) => (
                  <button
                    key={option.value || "auto"}
                    type="button"
                    title={option.label}
                    aria-label={option.label}
                    aria-pressed={option.value === ink}
                    onClick={() => setInk(option.value)}
                    className={cn(
                      "size-8 rounded-full border-2 transition",
                      option.value === ink ? "border-zinc-900 ring-2 ring-white ring-inset" : "border-zinc-200",
                    )}
                    style={{
                      background:
                        option.value || "conic-gradient(#7f1d1d, #7c2d12, #14532d, #1e3a8a, #4c1d95, #7f1d1d)",
                    }}
                  />
                ))}
              </div>
            </fieldset>
            {picture && (
              <div className="mt-4 grid gap-2">
                <label className="text-xs text-zinc-500">
                  Big line
                  <input
                    value={title ?? defaultTitle}
                    maxLength={TEXT_MAX}
                    placeholder="Leave empty to hide"
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-zinc-300 px-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-900"
                  />
                </label>
                <label className="text-xs text-zinc-500">
                  Small line
                  <input
                    value={caption}
                    maxLength={TEXT_MAX}
                    placeholder="Leave empty to hide"
                    onChange={(e) => setCaption(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-zinc-300 px-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-900"
                  />
                </label>
              </div>
            )}
            {failed && (
              <p role="status" className="mt-2 text-center text-xs text-zinc-500">
                This picture can&apos;t be used, so here is the plain code.
              </p>
            )}
            {editingLink ? (
              <LinkEditor
                pageId={page.id}
                shareUrl={info.shareUrl}
                onCancel={() => setEditingLink(false)}
                onSaved={(next) => {
                  setInfo(next);
                  setEditingLink(false);
                }}
              />
            ) : (
              <div className="mt-5 flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 pl-3">
                <ShareUrl url={info.shareUrl} name={nameSlug(info.recipientName)} />
                <button
                  type="button"
                  onClick={() => setEditingLink(true)}
                  aria-label="Change link"
                  title="Change link"
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={saveDesign}
              disabled={saveState !== "idle"}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-900 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-70"
            >
              {saveState === "saving" ? (
                <Spinner className="size-4" />
              ) : saveState === "saved" ? (
                <>
                  <Check size={15} aria-hidden /> Saved
                </>
              ) : (
                "Save this design"
              )}
            </button>
            {saveError ? (
              <p role="alert" className="mt-2 text-center text-xs text-red-600">
                {saveError}
              </p>
            ) : (
              <p className="mt-2 text-center text-xs text-zinc-500">
                Saved design comes back the next time you open Share.
              </p>
            )}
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
