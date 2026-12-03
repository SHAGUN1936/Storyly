"use client";

// Create a template from scratch: wish style, colours, and the pages in order. Then the editor opens.

import { ArrowDown, ArrowUp, Check, Music, PencilRuler, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { createStoryTemplate } from "@/app/(app)/admin/_actions/templates";
import { CATEGORY_DESIGNS, MiniPage } from "@/components/site/landing/mini-pages";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dropdown } from "@/components/ui/dropdown";
import { Field, Input } from "@/components/ui/form-controls";
import { MAX_NEW_PAGES, STORY_STYLES, STORY_THEMES, type StoryStyle } from "@/lib/editor/new-story";
import { layoutById, PAGE_LAYOUTS } from "@/lib/editor/page-layouts";
import { PAGE_MODES, type PageMode } from "@/lib/editor/story";
import { cn } from "@/lib/utils";

type PageRow = { key: number; layout: string; name: string };

const LAYOUTS = PAGE_LAYOUTS.map((l) => ({ value: l.id, label: l.label }));

export function NewStoryForm() {
  const router = useRouter();
  const nextKey = useRef(100);
  const rows = (layouts: string[]): PageRow[] =>
    layouts.map((layout) => ({ key: nextKey.current++, layout, name: "" }));
  const [name, setName] = useState("");
  const [style, setStyle] = useState(STORY_STYLES[0]);
  const [mode, setMode] = useState<PageMode>(STORY_STYLES[0].mode);
  const [theme, setTheme] = useState(STORY_STYLES[0].theme);
  const [pages, setPages] = useState<PageRow[]>(() =>
    STORY_STYLES[0].pages.map((layout, key) => ({ key, layout, name: "" })),
  );
  const [music, setMusic] = useState(true);
  const [busy, setBusy] = useState<"" | "create" | "blank">("");

  function pickStyle(next: StoryStyle) {
    setStyle(next);
    setMode(next.mode);
    setTheme(next.theme);
    setPages(rows(next.pages));
  }

  const change = (key: number, patch: Partial<PageRow>) =>
    setPages((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  const move = (index: number, step: -1 | 1) =>
    setPages((list) => {
      const copy = [...list];
      [copy[index], copy[index + step]] = [copy[index + step], copy[index]];
      return copy;
    });

  /** Two pages of one layout still get names of their own. */
  function named() {
    const used = new Set<string>();
    return pages.map(({ layout, name }) => {
      const base = name.trim() || layoutById(layout).label;
      let unique = base;
      for (let n = 2; used.has(unique); n++) unique = `${base} ${n}`;
      used.add(unique);
      return { layout, name: unique };
    });
  }

  async function create(blank: boolean) {
    setBusy(blank ? "blank" : "create");
    const result = await createStoryTemplate(
      blank
        ? {
            name: name.trim() || "Untitled wish",
            style: "single",
            mode: "",
            theme: "mono",
            music: false,
            pages: [{ layout: "blank", name: "Home" }],
          }
        : {
            name: name.trim() || `New ${style.label.toLowerCase()} wish`,
            style: style.id,
            mode,
            theme,
            music,
            pages: named(),
          },
    ).catch(() => null);
    // Stays busy while the editor opens, so a second press can't make another one
    if (result?.ok) return router.push(`/editor/${result.id}`);
    setBusy("");
    toast.error(result?.message ?? "Could not create the template. Please try again.");
  }

  const step = "mb-3 text-sm font-semibold text-zinc-900";

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <Card className="flex flex-wrap items-center justify-between gap-4 xl:col-span-2">
        <div>
          <p className="font-semibold text-zinc-900">Want an empty canvas?</p>
          <p className="mt-1 text-sm text-zinc-600">
            One blank page, straight into the editor. Add everything yourself.
          </p>
        </div>
        <Button
          variant="secondary"
          icon={<PencilRuler size={16} />}
          loading={busy === "blank"}
          loadingLabel="Opening…"
          disabled={!!busy}
          onClick={() => create(true)}
        >
          Start blank
        </Button>
      </Card>

      <div className="grid min-w-0 gap-6">
        <Card>
          <h2 className={step}>1. How should the wish feel?</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {STORY_STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={style.id === s.id}
                onClick={() => pickStyle(s)}
                className={cn(
                  "rounded-2xl border p-3 text-left transition",
                  style.id === s.id ? "border-zinc-900 ring-1 ring-zinc-900" : "border-zinc-200 hover:border-zinc-400",
                )}
              >
                <span className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-zinc-100">
                  <MiniPage
                    design={CATEGORY_DESIGNS[s.category] ?? "single"}
                    className="w-[44%] rounded-lg shadow-lg"
                  />
                </span>
                <span className="mt-2 block text-sm font-semibold text-zinc-900">{s.label}</span>
                <span className="block text-xs text-zinc-500">{s.hint}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className={step}>2. Name and look</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Template name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                placeholder={`New ${style.label.toLowerCase()} wish`}
              />
            </Field>
            <Field label="How the pages move">
              <Dropdown
                label="How the pages move"
                value={mode}
                options={PAGE_MODES.map((m) => ({ value: m.value, label: m.label }))}
                onChange={(value) => setMode(value as PageMode)}
              />
            </Field>
          </div>
          <p className="mt-4 mb-2 text-sm font-medium text-zinc-800">Colours</p>
          <div className="flex flex-wrap gap-2">
            {STORY_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={theme === t.id}
                onClick={() => setTheme(t.id)}
                className={cn(
                  "flex items-center gap-2 rounded-full border py-1.5 pr-3 pl-1.5 text-sm",
                  theme === t.id ? "border-zinc-900 font-medium" : "border-zinc-200 hover:border-zinc-400",
                )}
              >
                <span
                  className="flex size-6 items-center justify-center rounded-full border border-black/10"
                  style={{ background: t.pattern?.startsWith("linear") ? t.pattern : t.bg }}
                >
                  <span className="size-2.5 rounded-full" style={{ background: t.accent }} />
                </span>
                {t.label}
                {theme === t.id && <Check size={14} aria-hidden />}
              </button>
            ))}
          </div>
          <label className="mt-4 flex w-fit cursor-pointer items-center gap-2 text-sm text-zinc-800">
            <input
              type="checkbox"
              checked={music}
              onChange={(e) => setMusic(e.target.checked)}
              className="size-4 accent-zinc-900"
            />
            <Music size={15} aria-hidden /> Let people add a song
          </label>
        </Card>
      </div>

      <div className="grid min-w-0 gap-6">
        <Card>
          <h2 className={step}>3. Pages ({pages.length})</h2>
          <ol className="space-y-2">
            {pages.map((page, i) => (
              <li key={page.key} className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 p-2">
                <span className="w-6 text-center text-sm text-zinc-500">{i + 1}</span>
                <Dropdown
                  label={`What page ${i + 1} is`}
                  value={page.layout}
                  options={LAYOUTS}
                  onChange={(layout) => change(page.key, { layout })}
                  className="w-44"
                />
                <input
                  aria-label={`Name of page ${i + 1}`}
                  value={page.name}
                  onChange={(e) => change(page.key, { name: e.target.value })}
                  maxLength={40}
                  placeholder={layoutById(page.layout).label}
                  className="h-10 min-w-32 flex-1 rounded-lg border border-zinc-300 px-3 text-sm focus:border-zinc-900 focus:outline-hidden"
                />
                <span className="ml-auto flex">
                  {[
                    { label: "Move up", icon: ArrowUp, off: i === 0, run: () => move(i, -1) },
                    { label: "Move down", icon: ArrowDown, off: i === pages.length - 1, run: () => move(i, 1) },
                    {
                      label: "Remove",
                      icon: Trash2,
                      off: pages.length === 1,
                      run: () => setPages((l) => l.filter((p) => p.key !== page.key)),
                    },
                  ].map(({ label, icon: Icon, off, run }) => (
                    <button
                      key={label}
                      type="button"
                      aria-label={`${label} page ${i + 1}`}
                      title={label}
                      disabled={off}
                      onClick={run}
                      className="flex size-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
                    >
                      <Icon size={16} aria-hidden />
                    </button>
                  ))}
                </span>
                <p className="w-full pl-8 text-xs text-zinc-500">{layoutById(page.layout).hint}</p>
              </li>
            ))}
          </ol>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            icon={<Plus size={15} />}
            disabled={pages.length >= MAX_NEW_PAGES}
            onClick={() => setPages((list) => [...list, ...rows(["photo"])])}
          >
            Add a page
          </Button>
        </Card>

        <Button
          className="justify-self-start"
          icon={<PencilRuler size={16} />}
          loading={busy === "create"}
          loadingLabel="Opening the editor…"
          disabled={!!busy}
          onClick={() => create(false)}
        >
          Create and open the editor
        </Button>
      </div>
    </div>
  );
}
