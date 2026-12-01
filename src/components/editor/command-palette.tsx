"use client";

// Ctrl+K: type to do anything in the editor, add a block, or jump to something on the page.

import { Search, type LucideIcon } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export type Command = {
  id: string;
  label: string;
  /** Heading it is listed under. */
  group: string;
  icon: LucideIcon;
  keys?: string;
  run: () => void;
};

const MOST = 60;

export function CommandPalette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/);
    return commands
      .filter((c) => words.every((word) => `${c.group} ${c.label}`.toLowerCase().includes(word)))
      .slice(0, MOST);
  }, [commands, query]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    input.current?.focus();
    return () => before?.focus?.();
  }, []);
  useEffect(() => {
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, shown]);

  function run(command: Command | undefined) {
    if (!command) return;
    onClose();
    command.run();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    // Nothing typed here may reach the editor's own shortcuts
    e.stopPropagation();
    const count = Math.max(1, shown.length);
    const keys: Record<string, () => void> = {
      ArrowDown: () => setActive((active + 1) % count),
      ArrowUp: () => setActive((active - 1 + count) % count),
      Enter: () => run(shown[active]),
      Escape: onClose,
      Tab: () => {},
    };
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") keys[e.key] = onClose;
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex justify-center bg-zinc-950/60 px-4 pt-[12vh]"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Commands"
        onKeyDown={onKeyDown}
        className="flex h-fit max-h-[65vh] w-full max-w-xl animate-fade-in flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4">
          <Search size={17} className="shrink-0 text-zinc-500" aria-hidden />
          <input
            ref={input}
            role="combobox"
            aria-label="Search commands"
            aria-expanded
            aria-controls={`${id}-list`}
            aria-activedescendant={shown[active] ? `${id}-${active}` : undefined}
            value={query}
            spellCheck={false}
            placeholder="Add a heading, go to the cake, preview…"
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            className="h-13 w-full bg-transparent text-sm text-zinc-900 outline-hidden placeholder:text-zinc-400"
          />
        </div>
        <div ref={list} id={`${id}-list`} role="listbox" aria-label="Commands" className="overflow-y-auto p-2">
          {shown.map((command, i) => {
            const Icon = command.icon;
            return (
              <div key={command.id}>
                {command.group !== shown[i - 1]?.group && (
                  <p className="px-2.5 pt-3 pb-1 text-[11px] font-medium text-zinc-500">{command.group}</p>
                )}
                <div
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  data-active={i === active}
                  onPointerMove={() => i !== active && setActive(i)}
                  onClick={() => run(command)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-zinc-700",
                    i === active && "bg-zinc-100 text-zinc-900",
                  )}
                >
                  <Icon size={16} className="shrink-0 text-zinc-500" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{command.label}</span>
                  {command.keys && <span className="text-[11px] text-zinc-500">{command.keys}</span>}
                </div>
              </div>
            );
          })}
          {!shown.length && <p className="px-2.5 py-6 text-center text-sm text-zinc-500">Nothing found</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
