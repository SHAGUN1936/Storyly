// "Forgot password": the emailed link, and setting the new password with it.
//
// The link carries a signed token, so nothing about it is stored. It stops working
//   - after 30 minutes
//   - once the password changes, so each link works only once (the token includes a mark of the current password)
// It is signed with its own key: it can't be used as a login, and a login can't be used as a reset link.

import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { siteUrl } from "@/config/site";
import { hashPassword } from "./auth";
import { db } from "./db";
import { escapeHtml, sendMail } from "./mail";
import { firstName, toId } from "./utils";

const MINUTES = 30;
/** An account gets at most one email in this many minutes, however often someone asks. */
const WAIT_MINUTES = 3;

function resetKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is missing. Add it to your .env file.");
  return createHmac("sha256", secret).update("storyly password reset v1").digest();
}

/** Changes whenever the password does, and reveals nothing about it. Google-only accounts have no password yet. */
const passwordMark = (userId: string, password: string | null) =>
  createHmac("sha256", resetKey())
    .update(`${userId}\0${password ?? ""}`)
    .digest("base64url");

/**
 * Where the link leads. Never taken from the request: a forged Host header could send the token to another site.
 * While developing it opens the local site, because only that one has the same AUTH_SECRET for sure.
 */
const linkBase = () =>
  process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_SITE_URL
    ? siteUrl()
    : `http://localhost:${process.env.PORT || 3001}`;

/** Emails a reset link, if there is an account with this email. Says nothing about whether there is. */
export async function sendPasswordReset(email: string) {
  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, password: true } });
  if (!user) return;

  // Checked and claimed in one step, so many requests at the same moment still send one email
  const now = new Date();
  const claimed = await db.user.updateMany({
    where: {
      id: user.id,
      OR: [
        { resetSentAt: null },
        { resetSentAt: { isSet: false } },
        { resetSentAt: { lt: new Date(now.getTime() - WAIT_MINUTES * 60_000) } },
      ],
    },
    data: { resetSentAt: now },
  });
  if (!claimed.count) return;

  const token = await new SignJWT({ mark: passwordMark(user.id, user.password) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MINUTES}m`)
    .sign(resetKey());
  const link = `${linkBase()}/reset-password?token=${token}`;
  const hello = `Hi ${firstName(user.name) || "there"},`;
  const safety = `This link works once, for ${MINUTES} minutes. If you didn't ask for it, ignore this email: your password stays the same.`;

  try {
    await sendMail({
      to: email,
      subject: "Reset your Storyly password",
      text: [hello, "Open this link to choose a new password:", link, safety].join("\n\n"),
      html: `<body style="margin:0;background:#f4f4f5">
<table role="presentation" width="100%" style="background:#f4f4f5"><tr><td align="center" style="padding:36px 14px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:20px"><tr><td style="padding:36px 32px">
<p style="margin:0 0 28px;font:700 20px Arial,sans-serif;color:#09090b">Storyly</p>
<h1 style="margin:0 0 14px;font:700 24px/1.25 Arial,sans-serif;color:#09090b">Reset your password</h1>
<p style="margin:0 0 24px;font:15px/1.6 Arial,sans-serif;color:#3f3f46">${escapeHtml(hello)} choose a new password for your Storyly account with this button.</p>
<a href="${link}" style="display:inline-block;padding:13px 26px;border-radius:12px;background:#09090b;font:700 15px Arial,sans-serif;color:#ffffff;text-decoration:none">Choose a new password</a>
<p style="margin:26px 0 0;font:13px/1.6 Arial,sans-serif;color:#71717a">${safety}</p>
<p style="margin:18px 0 0;font:12px/1.6 Arial,sans-serif;color:#71717a;word-break:break-all">If the button doesn't work, open this link:<br><a href="${link}" style="color:#3f3f46">${link}</a></p>
</td></tr></table></td></tr></table></body>`,
    });
  } catch (err) {
    // Nothing was sent, so they can ask again straight away
    await db.user.updateMany({ where: { id: user.id, resetSentAt: now }, data: { resetSentAt: null } });
    throw err;
  }
}

/** The account a link is for, or null when the link is wrong, too old or already used. */
async function accountFor(token: string) {
  try {
    const { payload } = await jwtVerify(token, resetKey(), { algorithms: ["HS256"], requiredClaims: ["exp", "sub"] });
    const id = toId(payload.sub);
    if (!id || typeof payload.mark !== "string") return null;
    const user = await db.user.findUnique({ where: { id }, select: { id: true, password: true } });
    if (!user) return null;
    const mark = Buffer.from(passwordMark(user.id, user.password));
    const given = Buffer.from(payload.mark);
    return mark.length === given.length && timingSafeEqual(mark, given) ? user : null;
  } catch (err) {
    // A bad token is expected. Anything else (such as the database being unreachable) is a real problem
    if (err instanceof Error && "code" in err && String(err.code).startsWith("ERR_J")) return null;
    throw err;
  }
}

/** Only looks: opening the link (as email scanners do) never uses it up. */
export const isResetLinkValid = async (token: string) => !!(await accountFor(token));

/** Sets the new password and signs out every device. False when the link can't be used any more. */
export async function resetPassword(token: string, newPassword: string) {
  const user = await accountFor(token);
  if (!user) return false;
  const password = await hashPassword(newPassword);
  // Only while the password is still the one the link was made for, so two uses at once can't both work
  const { count } = await db.user.updateMany({
    where: {
      id: user.id,
      ...(user.password ? { password: user.password } : { OR: [{ password: null }, { password: { isSet: false } }] }),
    },
    data: { password, passwordResetAt: new Date(), resetSentAt: null },
  });
  return count === 1;
}
