// What visitors send from a shared page, emailed to the address its owner chose.
// The address comes from the page record, never from the visitor, so this can't be used to email anyone else.
// Nothing that is sent is stored here.

import "server-only";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { sendMail, type Mail } from "@/lib/mail";
import { photoBytes, type Reply } from "@/lib/reply";

/** Most emails one page can send per hour. */
const HOURLY_LIMIT = 5;

async function emailOwner(slug: string, write: (from: string | null) => Omit<Mail, "to">) {
  const page = await db.page.findUnique({
    where: { shareSlug: slug },
    select: { id: true, status: true, wishEmail: true, wishTimes: true, recipientName: true },
  });
  if (!page || page.status !== "completed" || !page.wishEmail)
    throw new HttpError(404, "This page can't receive wishes.");

  const hourAgo = Date.now() - 60 * 60 * 1000;
  const recent = page.wishTimes.filter((t) => t.getTime() > hourAgo);
  if (recent.length >= HOURLY_LIMIT)
    throw new HttpError(429, "Abhi bahut saare messages ja chuke hain. Thodi der baad bhejiye.");
  // Counted before sending, so failed tries are limited too
  await db.page.update({ where: { id: page.id }, data: { wishTimes: [...recent, new Date()] } });

  try {
    await sendMail({ to: page.wishEmail, ...write(page.recipientName) });
  } catch (err) {
    console.error("[reply] email failed", err);
    throw new HttpError(502, "Abhi nahi ja paaya. Thodi der mein phir try kijiye.");
  }
}

export const emailWish = (slug: string, wish: string) =>
  emailOwner(slug, (name) => ({
    subject: name ? `A wish from ${name}` : "A new wish from your page",
    text: `Someone typed this wish on your page:\n\n${wish}\n\nAnyone with the page link can send a wish.`,
  }));

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const NOTE = "Anyone with the page link can send a reply. Storyly does not keep a copy of it.";

export function emailReply(slug: string, { answers, photo }: Reply) {
  return emailOwner(slug, (name) => {
    const title = name ? `${name} ne jawab bheja hai` : "Aapke page par jawab aaya hai";
    const time = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "long",
      timeStyle: "short",
    });
    const rows = answers
      .map(
        (a) => `<tr><td style="padding:0 0 20px">
<p style="margin:0 0 5px;font:600 13px Arial,sans-serif;color:#a3234b">${escapeHtml(a.question)}</p>
<p style="margin:0;font:17px/1.6 Georgia,serif;color:#2b1520;white-space:pre-line">${escapeHtml(a.answer)}</p>
</td></tr>`,
      )
      .join("");
    return {
      subject: title,
      text: [
        `${title}\n${time}`,
        ...answers.map((a) => `${a.question}\n${a.answer}`),
        ...(photo ? ["Photo is email ke saath judi hai."] : []),
        NOTE,
      ].join("\n\n"),
      html: `<body style="margin:0;background:#1c0913">
<table role="presentation" width="100%" style="background:#1c0913"><tr><td align="center" style="padding:32px 14px">
<table role="presentation" width="100%" style="max-width:560px;background:#fffaf1;border-radius:18px;border-top:6px solid #d8a657"><tr><td style="padding:32px 28px 14px">
<h1 style="margin:0 0 6px;font:600 27px/1.25 Georgia,serif;color:#5c0a1c">${escapeHtml(title)}</h1>
<p style="margin:0 0 26px;font:14px Arial,sans-serif;color:#75606a">${escapeHtml(time)}</p>
<table role="presentation" width="100%">${rows}</table>
${photo ? `<img src="cid:photo" alt="Photo" width="504" style="display:block;width:100%;max-width:504px;border-radius:12px;margin:0 0 22px">` : ""}
<p style="margin:0 0 14px;font:12px/1.5 Arial,sans-serif;color:#75606a">${NOTE}</p>
</td></tr></table></td></tr></table></body>`,
      attachments: photo
        ? [{ filename: "mood-photo.jpg", content: photoBytes(photo), contentType: "image/jpeg", cid: "photo" }]
        : undefined,
    };
  });
}
