"use server";

import { OAuth2Client } from "google-auth-library";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { failure, parseForm, success, type ActionState } from "@/lib/action";
import { checkPassword, endSession, hashPassword, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { toFriendlyError } from "@/lib/http";
import { mailEnabled } from "@/lib/mail";
import { checkResetCode, resetPassword, sendResetCode } from "@/lib/password-reset";
import { firstName } from "@/lib/utils";
import { forgotPasswordSchema, loginSchema, newPasswordSchema, resetCodeSchema, signupSchema } from "@/lib/validators";
import { isAdmin } from "@/lib/roles";

/** What the login/signup forms get back. On success the page shows `message` and goes to `redirectTo`. */
export type AuthState = { ok: true; message: string; redirectTo: string } | { ok: false; message: string } | null;

/** Admins land on the admin panel, everyone else in their studio. */
const homeFor = (role: string) => (isAdmin(role) ? "/admin" : "/studio");

/** Runs an auth step and turns unexpected errors (e.g. database down) into a friendly message. */
async function safely(step: () => Promise<AuthState>): Promise<AuthState> {
  try {
    return await step();
  } catch (err) {
    console.error("[auth]", err);
    return { ok: false, message: toFriendlyError(err).message };
  }
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = parseForm(loginSchema, formData);
  if (!parsed.ok) return parsed.state as AuthState;

  return safely(async () => {
    const user = await db.user.findUnique({ where: { email: parsed.data.email } });
    const valid = user?.password && (await checkPassword(parsed.data.password, user.password));
    if (!user || !valid) return failure("Invalid email or password") as AuthState;

    await startSession(user.id);
    return { ok: true, message: `Welcome back, ${firstName(user.name) || "friend"}`, redirectTo: homeFor(user.role) };
  });
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = parseForm(signupSchema, formData);
  if (!parsed.ok) return parsed.state as AuthState;
  const { name, email, password } = parsed.data;

  return safely(async () => {
    if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
      return failure("Email already registered") as AuthState;
    }
    const user = await db.user.create({ data: { name, email, password: await hashPassword(password) } });
    await startSession(user.id);
    return {
      ok: true,
      message: `Welcome to Storyly, ${firstName(user.name) || "friend"}`,
      redirectTo: homeFor(user.role),
    };
  });
}

/** Signs in (or signs up) with the credential from the Google button. */
export async function googleSignIn(credential: string): Promise<AuthState> {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return failure("Google sign-in is not set up yet.") as AuthState;

  return safely(async () => {
    const ticket = await new OAuth2Client(clientId)
      .verifyIdToken({ idToken: credential, audience: clientId })
      .catch(() => null);
    const profile = ticket?.getPayload();
    if (!profile?.email || !profile.email_verified)
      return failure("Google sign-in failed. Please try again.") as AuthState;

    const email = profile.email.toLowerCase();
    const existing = await db.user.findUnique({ where: { email } });
    const user = existing
      ? existing.googleId
        ? existing
        : await db.user.update({
            where: { id: existing.id },
            data: { googleId: profile.sub, avatar: existing.avatar || profile.picture },
          })
      : await db.user.create({
          data: { email, name: profile.name || email, avatar: profile.picture, googleId: profile.sub },
        });

    await startSession(user.id);
    return { ok: true, message: `Welcome, ${firstName(user.name) || "friend"}`, redirectTo: homeFor(user.role) };
  });
}

/**
 * Forgot password, step 1: emails a 6-digit code. The answer is the same whether or not the account exists, and the
 * work is done after answering, so its speed gives nothing away either.
 */
export async function requestPasswordCode(email: string): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Enter a valid email");
  if (!mailEnabled()) return failure("Email is not set up yet. Please contact support.");
  after(() => sendResetCode(parsed.data.email).catch((err) => console.error("[auth] code email failed", err?.message)));
  return success("Code sent");
}

/** Step 2: the right code gives a pass for step 3. Every kind of wrong code gets the same answer. */
export async function checkPasswordCode(
  email: string,
  code: string,
): Promise<{ ok: true; pass: string } | { ok: false; message: string }> {
  try {
    const parsed = resetCodeSchema.safeParse({ email, code });
    const pass = parsed.success && (await checkResetCode(parsed.data.email, parsed.data.code));
    if (pass) return { ok: true, pass };
    return { ok: false, message: "This code is wrong or no longer works. Check it, or send a new one." };
  } catch (err) {
    console.error("[auth]", err);
    return { ok: false, message: toFriendlyError(err).message };
  }
}

/** Step 3: sets the new password and signs them in. */
export async function setNewPassword(pass: string, password: string, confirm: string): Promise<AuthState> {
  const parsed = newPasswordSchema.safeParse({ pass, password, confirm });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Check the password") as AuthState;
  return safely(async () => {
    const user = await resetPassword(parsed.data.pass, parsed.data.password);
    if (!user) return failure("This took too long, or was already done. Please start again.") as AuthState;
    await startSession(user.id);
    return {
      ok: true,
      message: `Password saved. Welcome back, ${firstName(user.name) || "friend"}`,
      redirectTo: homeFor(user.role),
    };
  });
}

export async function logout() {
  await endSession();
  redirect("/login?signed-out=1");
}
