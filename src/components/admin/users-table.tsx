"use client";

// Admin → Users and roles, made for long lists: the search and role tabs stay on screen, results change as you
// type, only the list scrolls, and a role can be given to one account or to everyone ticked. The super admin also
// gets "Add user".

import { ChevronLeft, ChevronRight, Search, Trash2, UserPlus, Users, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteUser, setRoles } from "@/app/(app)/admin/_actions/people";
import { AddUserDialog } from "@/components/admin/add-user-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dropdown } from "@/components/ui/dropdown";
import { ROLES, type AccountRole, type RoleValue } from "@/lib/roles";
import { cn } from "@/lib/utils";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  joined: string;
  google: boolean;
  pages: number;
  isMe: boolean;
};

const PER_PAGE = 50;
const OPTIONS = ROLES.map(({ value, label }) => ({ value, label }));
const labelOf = (role: AccountRole) => ROLES.find((r) => r.value === role)?.label ?? "Super admin";
/** The super admin is listed under the Admin tab too. */
const inTab = (u: UserRow, tab: RoleValue | "") => !tab || u.role === tab || (tab === "admin" && u.role === "superadmin");
/** Your own account and the super admin's can't be changed or deleted from the list. */
const locked = (u: UserRow) => u.isMe || u.role === "superadmin";

type Asking = { kind: "role"; people: UserRow[]; role: RoleValue } | { kind: "delete"; person: UserRow } | null;

export function UsersTable({ users, canAdd = false }: { users: UserRow[]; canAdd?: boolean }) {
  const [adding, setAdding] = useState(false);
  const stopAdding = useCallback(() => setAdding(false), []);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<RoleValue | "">("");
  const [asked, setPage] = useState(1);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState<Asking>(null);
  const [saving, startSaving] = useTransition();
  const list = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLInputElement>(null);

  const found = useMemo(() => {
    const words = search.trim().toLowerCase();
    return users.filter(
      (u) => inTab(u, tab) && (!words || `${u.name} ${u.email}`.toLowerCase().includes(words)),
    );
  }, [users, search, tab]);
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const page = Math.min(asked, pages);
  const shown = found.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  // Only people who still exist can stay ticked
  const chosen = users.filter((u) => ticked.has(u.id) && !locked(u));
  const tickable = shown.filter((u) => !locked(u));
  const allTicked = tickable.length > 0 && tickable.every((u) => ticked.has(u.id));

  // Braces matter: newer browsers return a promise from scrollTo, which an effect must not return
  useEffect(() => {
    list.current?.scrollTo({ top: 0 });
  }, [page, search, tab]);
  // "/" jumps to the search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      box.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tick = (ids: string[], on: boolean) =>
    setTicked((before) => {
      const next = new Set(before);
      for (const id of ids)
        if (on) next.add(id);
        else next.delete(id);
      return next;
    });

  function give(people: UserRow[], role: RoleValue) {
    startSaving(async () => {
      const result = await setRoles(
        people.map((p) => p.id),
        role,
      ).catch(() => null);
      if (result?.ok) {
        toast.success(result.message);
        setTicked(new Set());
      } else toast.error(result?.message ?? "Could not change the role");
    });
  }

  /** Making or removing an admin, and changing many at once, is asked about first. */
  function choose(people: UserRow[], role: RoleValue) {
    const changing = people.filter((p) => p.role !== role);
    if (!changing.length) return;
    if (changing.length > 1 || role === "admin" || changing[0].role === "admin")
      setAsking({ kind: "role", people: changing, role });
    else give(changing, role);
  }

  function confirmed() {
    const now = asking;
    setAsking(null);
    if (now?.kind === "role") give(now.people, now.role);
    if (now?.kind === "delete")
      startSaving(async () => {
        try {
          await deleteUser(now.person.id);
          toast.success("Account deleted");
        } catch {
          toast.error("Could not delete the account");
        }
      });
  }

  const tabs = [{ value: "" as const, label: "Everyone" }, ...OPTIONS];
  const about = ROLES.find((r) => r.value === tab)?.can;
  const arrow =
    "flex size-8 items-center justify-center rounded-lg border border-zinc-200 bg-white disabled:opacity-40";

  return (
    // On large screens the whole page is this tall, so only the list scrolls
    <div className="flex flex-col lg:h-[calc(100dvh-14.25rem)] lg:min-h-96">
      <div className="sticky top-14 z-20 -mx-1 space-y-2 bg-zinc-50 px-1 pt-1 pb-3 lg:static">
        <div className="flex gap-2">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Search by name or email</span>
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400" aria-hidden />
            <input
              ref={box}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email"
              className="h-11 w-full rounded-xl border border-zinc-300 bg-white pr-10 pl-10 text-sm focus:border-zinc-900 focus:outline-hidden"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear the search"
                onClick={() => setSearch("")}
                className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
              >
                <X size={15} aria-hidden />
              </button>
            )}
          </label>
          {canAdd && (
            <Button className="h-11 shrink-0" icon={<UserPlus size={16} aria-hidden />} onClick={() => setAdding(true)}>
              Add user
            </Button>
          )}
        </div>
        <div role="tablist" aria-label="Roles" className="flex gap-1.5 overflow-x-auto">
          {tabs.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => {
                setTab(value);
                setPage(1);
              }}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium",
                tab === value
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
              )}
            >
              {label}
              <span className="text-xs opacity-70">
                {users.filter((u) => inTab(u, value)).length}
              </span>
            </button>
          ))}
        </div>
        {about && <p className="text-xs leading-5 text-zinc-500">{about}</p>}
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="flex min-h-13 flex-wrap items-center gap-3 border-b border-zinc-200 px-4 py-2 text-sm">
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={allTicked}
              disabled={!tickable.length}
              onChange={(e) =>
                tick(
                  tickable.map((u) => u.id),
                  e.target.checked,
                )
              }
              className="size-4 accent-zinc-900"
            />
            <span className="font-medium text-zinc-900">
              {chosen.length
                ? `${chosen.length} selected`
                : `${found.length} ${found.length === 1 ? "account" : "accounts"}`}
            </span>
          </label>
          {chosen.length > 0 && (
            <span className="ml-auto flex flex-wrap items-center gap-2">
              <span className="text-zinc-600">Give them the role:</span>
              {OPTIONS.map((role) => (
                <button
                  key={role.value}
                  type="button"
                  disabled={saving}
                  onClick={() => choose(chosen, role.value)}
                  className="h-8 rounded-lg border border-zinc-200 px-3 text-sm font-medium hover:border-zinc-900 disabled:opacity-50"
                >
                  {role.label}
                </button>
              ))}
              <button type="button" onClick={() => setTicked(new Set())} className="text-zinc-500 underline">
                Cancel
              </button>
            </span>
          )}
        </div>

        <ul ref={list} aria-busy={saving} className="min-h-0 flex-1 divide-y divide-zinc-100 overflow-y-auto">
          {shown.map((u) => (
            <li
              key={u.id}
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)_auto_2.25rem] items-center gap-x-3 px-4 py-2.5 text-sm md:grid-cols-[auto_minmax(0,1fr)_9rem_4.5rem_8rem_2.25rem]",
                ticked.has(u.id) && "bg-zinc-50",
              )}
            >
              <input
                type="checkbox"
                aria-label={`Select ${u.name}`}
                checked={ticked.has(u.id)}
                disabled={locked(u)}
                onChange={(e) => tick([u.id], e.target.checked)}
                className="size-4 accent-zinc-900 disabled:opacity-30"
              />
              <div className="min-w-0">
                <p className="truncate font-medium text-zinc-900">
                  {u.name}{" "}
                  {locked(u) && (
                    <span className="text-xs font-normal text-zinc-500">
                      ({[u.isMe && "you", u.role === "superadmin" && "super admin"].filter(Boolean).join(", ")})
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-zinc-500">
                  {u.email}
                  {u.google ? " · Google" : ""}
                </p>
              </div>
              <span className="hidden text-xs text-zinc-500 md:block">Joined {u.joined}</span>
              <span className="hidden text-xs text-zinc-500 md:block">
                {u.pages} {u.pages === 1 ? "page" : "pages"}
              </span>
              <span className="justify-self-end md:justify-self-start">
                {locked(u) ? (
                  <span className="text-zinc-600">{labelOf(u.role)}</span>
                ) : (
                  <Dropdown
                    size="sm"
                    label={`Role of ${u.name}`}
                    value={u.role}
                    options={OPTIONS}
                    className="w-26 md:w-32"
                    onChange={(role) => choose([u], role as RoleValue)}
                  />
                )}
              </span>
              <span className="justify-self-end">
                {!locked(u) && (
                  <button
                    type="button"
                    aria-label={`Delete ${u.email}`}
                    title="Delete account"
                    disabled={saving}
                    onClick={() => setAsking({ kind: "delete", person: u })}
                    className="flex size-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} aria-hidden />
                  </button>
                )}
              </span>
            </li>
          ))}
          {!shown.length && (
            <li className="flex flex-col items-center gap-2 px-4 py-16 text-sm text-zinc-500">
              <Users aria-hidden /> Nobody matches
            </li>
          )}
        </ul>

        {pages > 1 && (
          <div className="flex items-center justify-end gap-2 border-t border-zinc-200 px-4 py-2 text-sm text-zinc-600">
            <button
              type="button"
              aria-label="Previous"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className={arrow}
            >
              <ChevronLeft size={16} aria-hidden />
            </button>
            Page {page} of {pages}
            <button
              type="button"
              aria-label="Next"
              disabled={page === pages}
              onClick={() => setPage(page + 1)}
              className={arrow}
            >
              <ChevronRight size={16} aria-hidden />
            </button>
          </div>
        )}
      </div>

      {adding && <AddUserDialog onClose={stopAdding} />}
      <ConfirmDialog
        open={!!asking}
        title={asking?.kind === "delete" ? "Delete this account?" : "Change the role?"}
        message={
          asking?.kind === "delete"
            ? `Delete ${asking.person.email}? Their pages and share links are removed too. This can't be undone.`
            : asking
              ? `${asking.people.length === 1 ? asking.people[0].email : `${asking.people.length} accounts`} will become: ${labelOf(asking.role)}.${asking.role === "admin" ? " Admins have full control of the site and its users." : ""}`
              : ""
        }
        confirmLabel={asking?.kind === "delete" ? "Delete" : "Change"}
        onCancel={() => setAsking(null)}
        onConfirm={confirmed}
      />
    </div>
  );
}
