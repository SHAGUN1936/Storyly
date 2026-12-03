// Search, filters and page numbers for admin lists. They live in the address (?q=…&page=2), so the server does the work.

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormDropdown } from "@/components/ui/dropdown";
import { cn } from "@/lib/utils";

export type ListParams = Record<string, string | string[] | undefined>;

export const param = (params: ListParams, name: string) => {
  const value = params[name];
  return (typeof value === "string" ? value : "").trim().slice(0, 100);
};

/** True when `search` is in any of the texts, ignoring case. */
export const matches = (search: string, ...texts: Array<string | null | undefined>) =>
  !search || texts.some((t) => t?.toLowerCase().includes(search.toLowerCase()));

export function Filters({
  base,
  search,
  placeholder,
  selects = [],
}: {
  base: string;
  search: string;
  placeholder: string;
  selects?: Array<{ name: string; label: string; value: string; options: Array<{ value: string; label: string }> }>;
}) {
  const active = !!search || selects.some((s) => s.value);
  return (
    // The key starts the inputs again when the address changes (e.g. "Clear")
    <form
      key={[search, ...selects.map((s) => s.value)].join("|")}
      action={base}
      className="sticky top-14 z-20 -mx-1 mb-2 flex flex-wrap gap-2 bg-zinc-50 px-1 py-2"
    >
      <label className="relative min-w-52 flex-1">
        <span className="sr-only">Search</span>
        <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400" aria-hidden />
        <input
          type="search"
          name="q"
          defaultValue={search}
          placeholder={placeholder}
          className="h-10 w-full rounded-lg border border-zinc-300 bg-white pr-3 pl-9 text-sm focus:border-zinc-900 focus:outline-hidden"
        />
      </label>
      {selects.map((s) => (
        <div key={s.name} className="w-44">
          <FormDropdown name={s.name} label={s.label} defaultValue={s.value} options={s.options} />
        </div>
      ))}
      <Button type="submit" variant="secondary">
        Search
      </Button>
      {active && (
        <Link href={base} className="flex h-10 items-center px-2 text-sm text-zinc-600 underline underline-offset-4">
          Clear
        </Link>
      )}
    </form>
  );
}

/** The part of `items` on the asked page, and what <Pager> needs. */
export function paginate<T>(items: T[], asked: string, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(asked)) || 1));
  return { shown: items.slice((page - 1) * size, page * size), page, pages, total: items.length };
}

export function Pager({
  base,
  query,
  page,
  pages,
  total,
}: {
  base: string;
  query: Record<string, string>;
  page: number;
  pages: number;
  total: number;
}) {
  if (pages < 2) return null;
  const href = (n: number) => `${base}?${new URLSearchParams({ ...query, page: String(n) })}`;
  const arrow = "flex size-9 items-center justify-center rounded-lg border border-zinc-200 bg-white";
  const off = "pointer-events-none opacity-40";
  return (
    <nav aria-label="Pages of the list" className="mt-4 flex items-center justify-between gap-3 text-sm text-zinc-600">
      <span>{total} in all</span>
      <span className="flex items-center gap-2">
        <Link href={href(page - 1)} aria-label="Previous" className={cn(arrow, page === 1 && off)}>
          <ChevronLeft size={16} aria-hidden />
        </Link>
        Page {page} of {pages}
        <Link href={href(page + 1)} aria-label="Next" className={cn(arrow, page === pages && off)}>
          <ChevronRight size={16} aria-hidden />
        </Link>
      </span>
    </nav>
  );
}
