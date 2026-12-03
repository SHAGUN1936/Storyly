"use client";

// Admin → Users and roles → Add user (super admin only). After saving it shows the login details once, to copy
// and hand over: the password is stored only as a hash, so it can't be shown again.

import { Check, Copy, Wand2, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { createUser } from "@/app/(app)/admin/_actions/people";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { ROLES, type RoleValue } from "@/lib/roles";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

// No look-alike characters (0/O, 1/l/I), so a password can be read out or typed from a screenshot
const LETTERS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
const makePassword = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => LETTERS[n % LETTERS.length]).join("");

const EMPTY = { name: "", email: "", password: "", role: "user" as RoleValue };

export function AddUserDialog({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState(EMPTY);
  const [made, setMade] = useState(false);
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();
  const first = useRef<HTMLInputElement>(null);
  useScrollLock(true);

  useEffect(() => {
    if (!made) first.current?.focus();
  }, [made]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  const set = (part: Partial<typeof EMPTY>) => {
    setForm((before) => ({ ...before, ...part }));
    setError("");
  };

  function save(e: React.FormEvent) {
    e.preventDefault();
    startSaving(async () => {
      const result = await createUser(form).catch(() => null);
      if (result?.ok) {
        toast.success(result.message);
        setMade(true);
      } else setError(result?.message ?? "Could not add the account. Please try again.");
    });
  }

  async function copy() {
    const details = `Login: ${location.origin}/login\nEmail: ${form.email.trim().toLowerCase()}\nPassword: ${form.password}`;
    try {
      await navigator.clipboard.writeText(details);
      toast.success("Login details copied");
    } catch {
      toast.error("Could not copy. Please select the text and copy it.");
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-zinc-950/40 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add user"
    >
      <div className="max-h-[92dvh] w-full max-w-md animate-fade-in overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-zinc-900">{made ? "Account added" : "Add user"}</h2>
          <button
            type="button"
            aria-label="Close"
            disabled={saving}
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
          >
            <X size={17} aria-hidden />
          </button>
        </div>

        {made ? (
          <div className="space-y-4">
            <p className="text-sm leading-6 text-zinc-600">
              Send these to {form.name.trim()}. The password can&apos;t be shown again after you close this.
            </p>
            <dl className="space-y-2 rounded-xl bg-zinc-50 p-4 text-sm">
              <div>
                <dt className="text-xs text-zinc-500">Email</dt>
                <dd className="font-medium break-all text-zinc-900 select-all">{form.email.trim().toLowerCase()}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Password</dt>
                <dd className="font-mono break-all text-zinc-900 select-all">{form.password}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setForm(EMPTY);
                  setMade(false);
                }}
              >
                Add another
              </Button>
              <Button variant="secondary" icon={<Copy size={15} aria-hidden />} onClick={copy}>
                Copy
              </Button>
              <Button onClick={onClose}>Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={save} className="space-y-4">
            <Field label="Name">
              <Input
                ref={first}
                required
                maxLength={80}
                autoComplete="off"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                required
                autoComplete="off"
                value={form.email}
                onChange={(e) => set({ email: e.target.value })}
              />
            </Field>
            <div className="flex items-end gap-2">
              <Field label="Password" className="min-w-0 flex-1">
                <Input
                  required
                  minLength={6}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={(e) => set({ password: e.target.value })}
                />
              </Field>
              <Button
                variant="secondary"
                className="h-10 shrink-0"
                icon={<Wand2 size={15} aria-hidden />}
                onClick={() => set({ password: makePassword() })}
              >
                Make one
              </Button>
            </div>
            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 text-sm font-medium text-zinc-800">Role</legend>
              {ROLES.map((role) => (
                <label
                  key={role.value}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-xl border p-3",
                    form.role === role.value ? "border-zinc-900 bg-zinc-50" : "border-zinc-200 hover:border-zinc-400",
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    checked={form.role === role.value}
                    onChange={() => set({ role: role.value })}
                    className="mt-0.5 size-4 shrink-0 accent-zinc-900"
                  />
                  <span>
                    <span className="block text-sm font-medium text-zinc-900">{role.label}</span>
                    <span className="block text-xs leading-5 text-zinc-500">{role.can}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" loading={saving} loadingLabel="Adding…" icon={<Check size={15} aria-hidden />}>
                Add account
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
