// "Forgot password": a 6-digit code by email, then a new password.
//
//   1. sendResetCode(email)         emails a code
//   2. checkResetCode(email, code)  the right code gives a short-lived pass
//   3. resetPassword(pass, new)     sets the password and signs out every device
//
// Six digits can be guessed, so guessing is limited: 5 tries per code and 6 codes a day, so at most 30 tries a day for
// an account. A code works once, for 10 minutes. Only a keyed mark of it is stored, so a copy of the database doesn't
// reveal it. Nothing here tells the visitor whether an account exists.

import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { hashPassword } from "./auth";
import { db } from "./db";
import { escapeHtml, sendMail } from "./mail";
import { firstName, toId } from "./utils";

const CODE_MINUTES = 10;
const TRIES_PER_CODE = 5;
/** Seconds before another code can be sent. The page counts down the same time. */
const WAIT_SECONDS = 60;
const CODES_PER_HOUR = 3;
const CODES_PER_DAY = 6;
/** How long they have to type the new password after the code was right. */
const PASS_MINUTES = 10;

const MINUTE = 60_000;
/** Used in place of an account that doesn't exist, so the same work is done. No account has this id. */
const NO_ACCOUNT = "000000000000000000000000";

/** Its own key: a pass can't be used as a login, and a login can't be used as a pass. */
function resetKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is missing. Add it to your .env file.");
  return createHmac("sha256", secret).update("storyly password reset v1").digest();
}

/** A keyed mark that reveals nothing about what it was made from. */
const markOf = (...parts: string[]) => createHmac("sha256", resetKey()).update(parts.join("\0")).digest("base64url");
const codeMark = (userId: string, code: string) => markOf("code", userId, code);
/** Changes whenever the password does. Google-only accounts have no password yet. */
const passwordMark = (userId: string, password: string | null) => markOf("password", userId, password ?? "");

function same(a: string, b: string) {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Emails a code, if there is an account with this email and it hasn't been sent too many. */
export async function sendResetCode(email: string) {
  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, name: true, resetSentAt: true, resetTimes: true },
  });
  if (!user) return;

  const now = new Date();
  const since = (ms: number) => user.resetTimes.filter((t) => now.getTime() - t.getTime() < ms);
  const today = since(24 * 60 * MINUTE);
  if (user.resetSentAt && now.getTime() - user.resetSentAt.getTime() < WAIT_SECONDS * 1000) return;
  if (since(60 * MINUTE).length >= CODES_PER_HOUR || today.length >= CODES_PER_DAY) return;

  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const mark = codeMark(user.id, code);
  // Only if no other request got here first, so many at the same moment still send one email
  const { count } = await db.user.updateMany({
    where: {
      id: user.id,
      ...(user.resetSentAt
        ? { resetSentAt: user.resetSentAt }
        : { OR: [{ resetSentAt: null }, { resetSentAt: { isSet: false } }] }),
    },
    data: {
      resetSentAt: now,
      resetTimes: [...today, now],
      resetCode: mark,
      resetCodeUntil: new Date(now.getTime() + CODE_MINUTES * MINUTE),
      resetCodeTries: 0,
    },
  });
  if (!count) return;

  const hello = `Hi ${firstName(user.name) || "there"},`;
  const safety = `It works once, for ${CODE_MINUTES} minutes. Never share it with anyone: Storyly will never ask you for it. If you didn't ask for this code, ignore this email. Your password stays the same.`;
  try {
    await sendMail({
      to: email,
      subject: "Your Storyly password code",
      text: [hello, `Your code to choose a new password is: ${code}`, safety].join("\n\n"),
      html: `<body style="margin:0;background:#f4f4f5">
<table role="presentation" width="100%" style="background:#f4f4f5"><tr><td align="center" style="padding:36px 14px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:20px"><tr><td style="padding:36px 32px">
<p style="margin:0 0 28px;font:700 20px Arial,sans-serif;color:#09090b">Storyly</p>
<h1 style="margin:0 0 14px;font:700 24px/1.25 Arial,sans-serif;color:#09090b">Your password code</h1>
<p style="margin:0 0 22px;font:15px/1.6 Arial,sans-serif;color:#3f3f46">${escapeHtml(hello)} type this code on the Storyly page to choose a new password.</p>
<p style="margin:0;padding:20px 8px;border-radius:14px;background:#09090b;text-align:center;font:700 34px 'Courier New',monospace;letter-spacing:10px;color:#ffffff">${code}</p>
<p style="margin:24px 0 0;font:13px/1.6 Arial,sans-serif;color:#71717a">${safety}</p>
</td></tr></table></td></tr></table></body>`,
    });
  } catch (err) {
    // Nothing was sent, so it doesn't count, and they can ask again straight away
    await db.user.updateMany({
      where: { id: user.id, resetCode: mark },
      data: { resetSentAt: null, resetTimes: today, resetCode: null, resetCodeUntil: null },
    });
    throw err;
  }
}

/** A pass for choosing a new password, or null when the code is wrong, too old, already used or tried too often. */
export async function checkResetCode(email: string, code: string) {
  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, password: true, resetCode: true },
  });
  const id = user?.id ?? NO_ACCOUNT;
  const mark = user?.resetCode ?? "none";
  // The try is counted before the code is compared, so trying many at the same moment gives no extra tries
  const { count } = await db.user.updateMany({
    where: {
      id,
      resetCode: mark,
      resetCodeUntil: { gt: new Date() },
      resetCodeTries: { lt: TRIES_PER_CODE },
    },
    data: { resetCodeTries: { increment: 1 } },
  });
  const right = same(codeMark(id, code), mark);
  if (!user || !count || !right) return null;

  // Used up now. Of two right answers at the same moment, only one gets a pass
  const used = await db.user.updateMany({
    where: { id, resetCode: mark },
    data: { resetCode: null, resetCodeUntil: null },
  });
  if (!used.count) return null;

  return new SignJWT({ mark: passwordMark(id, user.password) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(`${PASS_MINUTES}m`)
    .sign(resetKey());
}

/** The account a pass is for, or null when it is wrong, too old or already used. */
async function accountFor(pass: string) {
  try {
    const { payload } = await jwtVerify(pass, resetKey(), { algorithms: ["HS256"], requiredClaims: ["exp", "sub"] });
    const id = toId(payload.sub);
    if (!id || typeof payload.mark !== "string") return null;
    const user = await db.user.findUnique({
      where: { id },
      select: { id: true, name: true, role: true, password: true },
    });
    return user && same(passwordMark(user.id, user.password), payload.mark) ? user : null;
  } catch (err) {
    // A bad pass is expected. Anything else (such as the database being unreachable) is a real problem
    if (err instanceof Error && "code" in err && String(err.code).startsWith("ERR_J")) return null;
    throw err;
  }
}

/** Sets the new password and signs out every device. Returns the account, or null when the pass can't be used. */
export async function resetPassword(pass: string, newPassword: string) {
  const user = await accountFor(pass);
  if (!user) return null;
  const password = await hashPassword(newPassword);
  // Only while the password is still the one the pass was made for, so a pass works once
  const { count } = await db.user.updateMany({
    where: {
      id: user.id,
      ...(user.password ? { password: user.password } : { OR: [{ password: null }, { password: { isSet: false } }] }),
    },
    data: { password, passwordResetAt: new Date(), resetCode: null, resetCodeUntil: null },
  });
  return count === 1 ? { id: user.id, name: user.name, role: user.role } : null;
}
