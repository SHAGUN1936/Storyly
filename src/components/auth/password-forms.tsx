"use client";

// "Forgot password" (asks for the email) and "Choose a new password" (opened from the emailed link).

import { ArrowLeft, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { requestPasswordReset, setNewPassword } from "@/app/(auth)/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/form-controls";
import { AuthError, AuthLayout } from "./auth-layout";

function BackToSignIn() {
  return (
    <Link
      href="/login"
      className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-950"
    >
      <ArrowLeft size={15} aria-hidden /> Back to sign in
    </Link>
  );
}

export function ForgotPasswordScreen() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, null);
  const [email, setEmail] = useState("");
  const [again, setAgain] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAgain(false);
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  if (state?.ok && !again) {
    return (
      <AuthLayout title="Check your email" subtitle={state.message}>
        <div role="status" className="mt-8 flex gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <MailCheck size={20} className="mt-0.5 shrink-0 text-zinc-900" aria-hidden />
          <p className="text-sm leading-6 text-zinc-600">
            It can take a minute. Look in your spam folder too. Still nothing? Wait 3 minutes, then try again.
          </p>
        </div>
        <Button variant="secondary" className="mt-4 w-full" onClick={() => setAgain(true)}>
          Try again
        </Button>
        <BackToSignIn />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email, and we will send you a link to choose a new one."
    >
      {state && !state.ok && !pending && <AuthError message={state.message} />}
      <form onSubmit={handleSubmit} className="mt-8">
        <fieldset disabled={pending} className="space-y-4">
          <Field label="Email">
            <Input
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </Field>
          <Button type="submit" loading={pending} loadingLabel="Sending…" className="w-full">
            Send the link
          </Button>
        </fieldset>
      </form>
      <BackToSignIn />
    </AuthLayout>
  );
}

export function ResetPasswordScreen({ token, valid }: { token: string; valid: boolean }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(setNewPassword, null);
  const done = !!state?.ok;

  useEffect(() => {
    if (!state?.ok) return;
    toast.success(state.message);
    router.replace(state.redirectTo);
    router.refresh();
  }, [state, router]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  if (!valid) {
    return (
      <AuthLayout
        title="This link can't be used"
        subtitle="Links work once, for 30 minutes. Yours has expired or was already used."
      >
        <ButtonLink href="/forgot-password" className="mt-8 w-full">
          Get a new link
        </ButtonLink>
        <BackToSignIn />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Once you save it, every device is signed out. Sign in again with the new one."
    >
      {state && !state.ok && !pending && <AuthError message={state.message} />}
      <form onSubmit={handleSubmit} className="mt-8">
        <input type="hidden" name="token" value={token} />
        <fieldset disabled={pending || done} className="space-y-4">
          <Field label="New password" hint="At least 6 characters.">
            <PasswordInput name="password" autoComplete="new-password" minLength={6} required />
          </Field>
          <Field label="New password again">
            <PasswordInput name="confirm" autoComplete="new-password" minLength={6} required />
          </Field>
          <Button type="submit" loading={pending || done} loadingLabel="Saving…" className="w-full">
            Save password
          </Button>
        </fieldset>
      </form>
      <BackToSignIn />
    </AuthLayout>
  );
}
