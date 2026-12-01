"use client";

// What a page's sandboxed iframe can't do itself: use the camera, and send a reply to the page's owner.
//
//   page -> site   { type: "storyly:booth", mood? }          open the photo booth
//                  { type: "storyly:reply", answers: [{ question, answer }] }   review and send
//   site -> page   { type: "storyly:booth-result", mood }    a strip was added to the reply (never the photo itself)
//                  { type: "storyly:reply-result", ok, message?, cancelled? }
//
// Any template's code can send these messages, so they only open this site's own dialogs. The camera starts and
// a reply is sent only when the visitor presses the button here, and the page never receives their photo.

import { ImageOff, Send } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { readAnswers, type Answer } from "@/lib/reply";
import { cn } from "@/lib/utils";
import { MoodBooth } from "./mood-booth";
import { VisitorDialog, visitorButton } from "./visitor-dialog";

/** How replies are sent. Null when the page has no email to send them to. */
export type SendReply = (reply: { answers: Answer[]; photo?: string }) => Promise<{ ok: boolean; message?: string }>;

export function useVisitorTools(frame: RefObject<HTMLIFrameElement | null>, send: SendReply | null): ReactNode {
  const [booth, setBooth] = useState<{ mood?: string } | null>(null);
  const [answers, setAnswers] = useState<Answer[] | null>(null);
  const [photo, setPhoto] = useState("");
  const busy = useRef(false);
  useEffect(() => {
    busy.current = !!booth || !!answers;
  });

  // "*" because a sandboxed page has no origin of its own; these messages hold nothing private
  const tell = (message: object) => frame.current?.contentWindow?.postMessage(message, "*");

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      const page = frame.current?.contentWindow;
      if (!page || e.source !== page || busy.current) return;
      if (e.data?.type === "storyly:booth") {
        setBooth({ mood: typeof e.data.mood === "string" ? e.data.mood : undefined });
      }
      if (e.data?.type === "storyly:reply") {
        if (send) setAnswers(readAnswers(e.data.answers));
        else page.postMessage({ type: "storyly:reply-result", ok: false }, "*");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame, send]);

  if (booth) {
    return (
      <MoodBooth
        mood={booth.mood}
        canSend={!!send}
        onClose={() => setBooth(null)}
        onAdd={(strip, mood) => {
          setPhoto(strip);
          setBooth(null);
          tell({ type: "storyly:booth-result", mood });
        }}
      />
    );
  }
  if (answers && send) {
    return (
      <ReviewReply
        answers={answers}
        photo={photo}
        send={send}
        onClose={(result) => {
          setAnswers(null);
          if (result.ok) setPhoto("");
          tell({ type: "storyly:reply-result", ...result });
        }}
      />
    );
  }
  return null;
}

/** Everything that is about to be sent, and to whom. Each part can be left out. */
function ReviewReply({
  answers,
  photo,
  send,
  onClose,
}: {
  answers: Answer[];
  photo: string;
  send: SendReply;
  onClose: (result: { ok: boolean; message?: string; cancelled?: boolean }) => void;
}) {
  const [skipped, setSkipped] = useState<Set<number>>(() => new Set());
  const [withPhoto, setWithPhoto] = useState(!!photo);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const chosen = answers.filter((_, i) => !skipped.has(i));
  const empty = !chosen.length && !withPhoto;

  async function submit() {
    setSending(true);
    setError("");
    const result = await send({ answers: chosen, photo: withPhoto ? photo : undefined }).catch(() => ({
      ok: false,
      message: undefined,
    }));
    setSending(false);
    if (result.ok) onClose(result);
    else setError(result.message || "Abhi nahi ja paaya. Internet check karke phir try kijiye.");
  }

  return (
    <VisitorDialog
      title="Bhejne se pehle dekh lijiye"
      onClose={() => !sending && onClose({ ok: false, cancelled: true })}
    >
      <p className="text-sm leading-6 text-[#e6cfd8]">
        Neeche chuni hui cheezein <strong className="text-[#fff4ea]">page banane wale ko email</strong> se jaayengi. Jo
        nahi bhejna, uska tick hata dijiye. Is website par iski koi copy nahi rakhi jaati.
      </p>
      <ul className="mt-4 space-y-2">
        {answers.map((a, i) => (
          <li key={i}>
            <label
              className={cn(
                "flex cursor-pointer gap-3 rounded-2xl border border-white/15 bg-white/5 p-3.5",
                skipped.has(i) && "opacity-55",
              )}
            >
              <input
                type="checkbox"
                checked={!skipped.has(i)}
                disabled={sending}
                onChange={() =>
                  setSkipped((before) => {
                    const next = new Set(before);
                    if (!next.delete(i)) next.add(i);
                    return next;
                  })
                }
                className="mt-0.5 size-5 shrink-0 accent-[#f0c877]"
              />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-[#f7c873]">{a.question}</span>
                <span className="mt-1 block text-[15px] leading-6 break-words whitespace-pre-line">{a.answer}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      {withPhoto ? (
        <div className="mt-3 flex items-center gap-4 rounded-2xl border border-white/15 bg-white/5 p-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="Aapki photo strip" className="h-32 rounded-md" />
          <button type="button" disabled={sending} onClick={() => setWithPhoto(false)} className={visitorButton.line}>
            <ImageOff size={16} aria-hidden /> Photo hataiye
          </button>
        </div>
      ) : (
        photo && <p className="mt-3 text-sm text-[#e6cfd8]">Photo nahi bheji jaayegi.</p>
      )}

      {(error || empty) && (
        <p role="alert" className="mt-4 text-sm leading-6 text-[#ffc2cf]">
          {error || "Bhejne ke liye kam se kam ek cheez chuniye."}
        </p>
      )}
      <div className="sticky bottom-0 mt-5 grid grid-cols-2 gap-2 bg-[#1b0913] pt-2">
        <button
          type="button"
          disabled={sending}
          onClick={() => onClose({ ok: false, cancelled: true })}
          className={visitorButton.line}
        >
          Wapas jaaiye
        </button>
        <button type="button" disabled={sending || empty} onClick={submit} className={visitorButton.gold}>
          <Send size={16} aria-hidden /> {sending ? "Bhej rahe hain…" : "Email bhejiye"}
        </button>
      </div>
    </VisitorDialog>
  );
}
