"use client";

// "Forgot password", all on one page: the email, the 6-digit code sent to it, then the new password.
// After that they are signed in.

import { ArrowLeft } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { checkPasswordCode, requestPasswordCode, setNewPassword } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";
import { AuthError, AuthLayout } from "./auth-layout";

const DIGITS = 6;
/** Seconds until another code can be sent (the server has the same limit). */
const WAIT_SECONDS = 60;

const NO_CONNECTION = "Something went wrong. Check your internet and try again.";

type Step = "email" | "code" | "password";

export function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pass, setPass] = useState("");
  const [problem, setProblem] = useState({ message: "", count: 0 });
  const [wait, setWait] = useState(0);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const fail = (message: string) => setProblem((p) => ({ message, count: p.count + 1 }));
  const go = (next: Step) => {
    setProblem({ message: "", count: 0 });
    setCode("");
    setStep(next);
  };

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  function sendCode(again = false) {
    startTransition(async () => {
      try {
        const result = await requestPasswordCode(email);
        if (!result?.ok) return fail(result?.message ?? NO_CONNECTION);
        go("code");
        setWait(WAIT_SECONDS);
        if (again) toast.success("If it can be sent, a new code is on its way");
      } catch {
        fail(NO_CONNECTION);
      }
    });
  }

  function checkCode(typed: string) {
    startTransition(async () => {
      try {
        const result = await checkPasswordCode(email, typed);
        if (result.ok) {
          setPass(result.pass);
          go("password");
        } else {
          fail(result.message);
          setCode("");
        }
      } catch {
        fail(NO_CONNECTION);
        setCode("");
      }
    });
  }

  function savePassword(form: HTMLFormElement) {
    const data = new FormData(form);
    startTransition(async () => {
      try {
        const result = await setNewPassword(pass, String(data.get("password")), String(data.get("confirm")));
        if (!result?.ok) return fail(result?.message ?? NO_CONNECTION);
        setDone(true);
        toast.success(result.message);
        router.replace(result.redirectTo);
        router.refresh();
      } catch {
        fail(NO_CONNECTION);
      }
    });
  }

  const error = problem.message && !pending && <AuthError key={problem.count} message={problem.message} />;
  const textButton =
    "cursor-pointer font-medium text-zinc-900 underline-offset-4 hover:underline disabled:cursor-default disabled:text-zinc-500 disabled:no-underline";

  if (step === "code") {
    return (
      <AuthLayout
        title="Enter the code"
        subtitle={`If there is a Storyly account for ${email.trim()}, we have sent it a ${DIGITS}-digit code. It works for 10 minutes. Look in your spam folder too.`}
      >
        {error}
        <form
          className="mt-8 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === DIGITS && !pending) checkCode(code);
          }}
        >
          <CodeInput
            value={code}
            disabled={pending}
            attempt={problem.count}
            onChange={(typed) => {
              setCode(typed);
              if (typed.length === DIGITS) checkCode(typed);
            }}
          />
          <Button
            type="submit"
            loading={pending}
            loadingLabel="Please wait…"
            disabled={code.length < DIGITS}
            className="w-full"
          >
            Continue
          </Button>
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
          <button type="button" className={textButton} disabled={wait > 0 || pending} onClick={() => sendCode(true)}>
            {wait > 0 ? `New code in ${wait}s` : "Send a new code"}
          </button>
          <button type="button" className={textButton} disabled={pending} onClick={() => go("email")}>
            Change email
          </button>
        </div>
        <BackToSignIn />
      </AuthLayout>
    );
  }

  if (step === "password") {
    return (
      <AuthLayout
        title="Choose a new password"
        subtitle="The code is right. Once you save, you are signed in here and signed out everywhere else."
      >
        {error}
        <form
          className="mt-8"
          onSubmit={(e) => {
            e.preventDefault();
            savePassword(e.currentTarget);
          }}
        >
          {/* Helps password managers save it for the right account */}
          <input type="email" name="username" autoComplete="username" value={email.trim()} readOnly hidden />
          <fieldset disabled={pending || done} className="space-y-4">
            <Field label="New password" hint="At least 6 characters.">
              <PasswordInput name="password" autoComplete="new-password" minLength={6} required autoFocus />
            </Field>
            <Field label="New password again">
              <PasswordInput name="confirm" autoComplete="new-password" minLength={6} required />
            </Field>
            <Button type="submit" loading={pending || done} loadingLabel="Saving…" className="w-full">
              Save and sign in
            </Button>
          </fieldset>
        </form>
        <p className="mt-5 text-sm text-zinc-600">
          Taking too long?{" "}
          <button type="button" className={textButton} disabled={pending || done} onClick={() => go("email")}>
            Start again
          </button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle={`Enter your email, and we will send you a ${DIGITS}-digit code to choose a new one.`}
    >
      {error}
      <form
        className="mt-8"
        onSubmit={(e) => {
          e.preventDefault();
          sendCode();
        }}
      >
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
            Send code
          </Button>
        </fieldset>
      </form>
      <BackToSignIn />
    </AuthLayout>
  );
}

/**
 * Six boxes showing one ordinary text field that lies over them. So typing, pasting, deleting, screen readers and
 * "fill in the code from your email" on phones all work as usual.
 */
function CodeInput({
  value,
  onChange,
  disabled,
  attempt,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  /** Goes up with each problem, so the field is ready to type in again. */
  attempt: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!disabled) input.current?.focus();
  }, [attempt, disabled]);

  return (
    <div className="relative">
      <div aria-hidden className={cn("grid grid-cols-6 gap-2 transition-opacity", disabled && "opacity-60")}>
        {Array.from({ length: DIGITS }, (_, i) => {
          const active = focused && !disabled && i === Math.min(value.length, DIGITS - 1);
          return (
            <span
              key={i}
              className={cn(
                "flex h-14 items-center justify-center rounded-xl border bg-white text-2xl font-semibold text-zinc-900 transition-[border-color,box-shadow]",
                active ? "border-zinc-900 ring-4 ring-zinc-900/10" : value[i] ? "border-zinc-400" : "border-zinc-200",
              )}
            >
              {value[i] ? (
                <motion.span
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.15 }}
                >
                  {value[i]}
                </motion.span>
              ) : (
                active && <span className="h-6 w-px animate-pulse bg-zinc-900" />
              )}
            </span>
          );
        })}
      </div>
      <input
        ref={input}
        name="code"
        aria-label={`${DIGITS}-digit code from your email`}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, DIGITS))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // Always add or delete at the end: the boxes have no cursor to move
        onSelect={(e) => e.currentTarget.setSelectionRange(value.length, value.length)}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="one-time-code"
        // 16px or more, or iPhones zoom in
        className="absolute inset-0 size-full cursor-text text-base opacity-0"
      />
    </div>
  );
}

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
