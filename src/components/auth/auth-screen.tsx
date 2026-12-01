"use client";

// The shared login / signup screen (its frame is in auth-layout.tsx).
// Each mode only differs in copy and fields (see SCREENS below).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { googleSignIn, login, signup, type AuthState } from "@/app/(auth)/actions";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/form-controls";
import { AUTH_ITEM as ITEM, AuthError, AuthLayout } from "./auth-layout";
import { GoogleButton } from "./google-button";

type Mode = "login" | "signup";

const SCREENS = {
  login: {
    title: "Sign in to Storyly",
    subtitle: "Welcome back. Pick up where you left off.",
    submit: "Sign in",
    submitting: "Signing in…",
    switchText: "Don't have an account?",
    switchLink: { href: "/signup", label: "Create one" },
  },
  signup: {
    title: "Create your account",
    subtitle: "Free to start. No credit card required.",
    submit: "Create account",
    submitting: "Creating account…",
    switchText: "Already have an account?",
    switchLink: { href: "/login", label: "Sign in" },
  },
} as const;

export function AuthScreen({ mode }: { mode: Mode }) {
  const screen = SCREENS[mode];
  const router = useRouter();
  const [state, formAction, pending] = useActionState(mode === "login" ? login : signup, null);
  const [googleState, setGoogleState] = useState<AuthState>(null);
  const [googlePending, setGooglePending] = useState(false);
  const result = googleState ?? state;
  // While signing in (or after success, until the next page opens) nothing can be changed
  const locked = pending || googlePending || !!result?.ok;

  // On success: greet, then go to the studio (or admin panel).
  useEffect(() => {
    if (!result?.ok) return;
    toast.success(result.message);
    router.replace(result.redirectTo);
    router.refresh();
  }, [result, router]);

  // Arriving here after signing out: confirm it, then tidy the URL
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("signed-out")) return;
    toast.success("You have been signed out");
    url.searchParams.delete("signed-out");
    window.history.replaceState(null, "", url.pathname + url.search);
  }, []);

  // Submit manually so React keeps what the user typed when there is an error
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGoogleState(null);
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  async function handleGoogle(credential: string) {
    setGooglePending(true);
    setGoogleState(await googleSignIn(credential));
    setGooglePending(false);
  }

  return (
    <AuthLayout title={screen.title} subtitle={screen.subtitle}>
      {/* Google works for both: it signs in, or creates the account on first use */}
      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <>
          <motion.div variants={ITEM} className="mt-8">
            <div className={locked ? "pointer-events-none opacity-60" : undefined} aria-disabled={locked}>
              <GoogleButton onCredential={handleGoogle} />
            </div>
          </motion.div>
          <motion.div variants={ITEM} className="relative my-6 text-center text-xs text-zinc-500">
            <div className="absolute inset-x-0 top-1/2 h-px bg-zinc-200" />
            <span className="relative bg-white px-3">or continue with email</span>
          </motion.div>
        </>
      )}

      {result && !result.ok && <AuthError message={result.message} />}

      <form onSubmit={handleSubmit} className="mt-6">
        <fieldset disabled={locked} className="space-y-4 transition-opacity disabled:[&_input]:opacity-60">
          {mode === "signup" && (
            <motion.div variants={ITEM}>
              <Field label="Full name">
                <Input name="name" autoComplete="name" required />
              </Field>
            </motion.div>
          )}
          <motion.div variants={ITEM}>
            <Field label="Email">
              <Input type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
            </Field>
          </motion.div>
          <motion.div variants={ITEM}>
            <Field label="Password" hint={mode === "signup" ? "At least 6 characters." : undefined}>
              <PasswordInput
                name="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                minLength={mode === "signup" ? 6 : undefined}
                required
              />
            </Field>
            {mode === "login" && (
              <p className="mt-2 text-right text-sm">
                <Link href="/forgot-password" className="font-medium text-zinc-700 hover:text-zinc-950">
                  Forgot password?
                </Link>
              </p>
            )}
          </motion.div>
          <motion.div variants={ITEM}>
            <Button type="submit" loading={locked} loadingLabel={screen.submitting} className="w-full">
              {screen.submit}
            </Button>
          </motion.div>
        </fieldset>
      </form>

      <motion.p variants={ITEM} className="mt-8 text-sm text-zinc-600">
        {screen.switchText}{" "}
        <Link href={screen.switchLink.href} className="font-medium text-brand-700 hover:text-brand-800">
          {screen.switchLink.label}
        </Link>
      </motion.p>
      {mode === "signup" && (
        <motion.p variants={ITEM} className="mt-6 text-xs leading-5 text-zinc-500">
          By creating an account you agree to our{" "}
          <Link href="/terms" className="underline hover:text-zinc-700">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-zinc-700">
            Privacy Policy
          </Link>
          .
        </motion.p>
      )}
    </AuthLayout>
  );
}
