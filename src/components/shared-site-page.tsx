"use client";

// A shared page, plus what its sandboxed iframe can't do itself: the camera and replies (see visitor-tools),
// noticing when someone blows into the microphone (see lib/blow-detector), and sending a wish from older pages.

import { useCallback, useEffect, useRef } from "react";
import { useVisitorTools, type SendReply } from "@/components/app/visitor-tools";
import { SiteFrame } from "@/components/site-frame";
import { useBlowDetector } from "@/lib/blow-detector";

export function SharedSitePage({
  html,
  title,
  slug,
  acceptsReplies,
}: {
  html: string;
  title: string;
  slug: string;
  /** The owner has set an email for replies. */
  acceptsReplies: boolean;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  useBlowDetector(frame);

  const send = useCallback<SendReply>(
    async (reply) => {
      const res = await fetch(`/api/share/${encodeURIComponent(slug)}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reply),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      return { ok: res.ok, message: data.message };
    },
    [slug],
  );
  const tools = useVisitorTools(frame, acceptsReplies ? send : null);

  useEffect(() => {
    async function onMessage(e: MessageEvent) {
      const page = frame.current?.contentWindow;
      if (!page || e.source !== page || e.data?.type !== "storyly:wish") return;
      let result: { ok: boolean; message?: string };
      try {
        const res = await fetch(`/api/share/${encodeURIComponent(slug)}/wish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wish: String(e.data.wish ?? "") }),
        });
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        result = { ok: res.ok, message: data.message };
      } catch {
        result = { ok: false };
      }
      // "*" because a sandboxed page has no origin of its own; the message holds nothing private
      page.postMessage({ type: "storyly:wish-result", ...result }, "*");
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [slug]);

  return (
    <>
      <SiteFrame ref={frame} html={html} title={title} />
      {tools}
    </>
  );
}
