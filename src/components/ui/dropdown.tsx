"use client";

// The site's own dropdown, used instead of the browser's <select>.
//
//   <Dropdown label="Category" value={category} options={[{ value: "love", label: "Love" }]} onChange={setCategory} />
//   <FormDropdown name="role" label="Role" defaultValue="user" options={…} />     inside a <form>
//
// Long lists get a search box. Keyboard: arrows, Home/End, Enter or Space, Escape; typing jumps to a match.

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Popover } from "./popover";

export type DropdownOption = {
  value: string;
  label: string;
  /** Small text on the right. */
  hint?: string;
  disabled?: boolean;
  /** How the label looks, e.g. a font's name in that font. */
  style?: React.CSSProperties;
};

type Props = {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  /** Read by screen readers. */
  label: string;
  size?: "sm" | "md";
  /** No border until hovered, for toolbars. */
  quiet?: boolean;
  /** Called as the list opens, e.g. to load what its options need. */
  onOpen?: () => void;
  className?: string;
};

/** Lists longer than this get a search box. */
const SEARCH_FROM = 9;

export function Dropdown({ value, options, onChange, label, size = "md", quiet, onOpen, className }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = options.find((o) => o.value === value);

  function show() {
    onOpen?.();
    setOpen(true);
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        data-value={value}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label ?? (value || "not set")}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
          e.preventDefault();
          show();
        }}
        className={cn(
          "flex w-full min-w-0 items-center justify-between gap-2 text-left text-zinc-900 outline-hidden transition-colors focus-visible:border-zinc-900",
          size === "sm" ? "h-8 rounded-md px-2 text-xs" : "h-10 rounded-lg px-3 text-sm",
          quiet
            ? "border border-transparent font-medium hover:bg-zinc-100"
            : "border border-zinc-200 bg-white hover:border-zinc-400",
          open && (quiet ? "bg-zinc-100" : "border-zinc-900"),
          className,
        )}
      >
        <span className="truncate" style={current?.style}>
          {current?.label ?? (value || "—")}
        </span>
        <ChevronDown
          size={size === "sm" ? 13 : 16}
          className={cn("shrink-0 text-zinc-500 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <Popover
          anchor={trigger}
          width={size === "sm" ? 176 : 220}
          className="flex flex-col"
          onClose={(refocus) => {
            setOpen(false);
            if (refocus) trigger.current?.focus();
          }}
        >
          <List
            label={label}
            value={value}
            options={options}
            size={size}
            onPick={(picked) => {
              setOpen(false);
              trigger.current?.focus();
              if (picked !== value) onChange(picked);
            }}
          />
        </Popover>
      )}
    </>
  );
}

function List({
  label,
  value,
  options,
  size,
  onPick,
}: {
  label: string;
  value: string;
  options: DropdownOption[];
  size: "sm" | "md";
  onPick: (value: string) => void;
}) {
  const searchable = options.length >= SEARCH_FROM;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value),
    ),
  );
  const id = useId();
  const focusable = useRef<HTMLInputElement & HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/);
    return options.filter((o) => {
      const text = `${o.label} ${o.hint ?? ""}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [options, query]);

  useEffect(() => focusable.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, shown]);

  /** The next option that can be picked, going round at the ends. */
  function step(from: number, by: number) {
    for (let i = 1; i <= shown.length; i++) {
      const next = (from + by * i + shown.length * i) % shown.length;
      if (!shown[next].disabled) return next;
    }
    return from;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const pick = () => {
      const option = shown[active];
      if (option && !option.disabled) onPick(option.value);
    };
    const keys: Record<string, () => void> = {
      ArrowDown: () => setActive(step(active, 1)),
      ArrowUp: () => setActive(step(active, -1)),
      Home: () => setActive(step(-1, 1)),
      End: () => setActive(step(shown.length, -1)),
      Enter: pick,
      ...(searchable ? {} : { " ": pick }),
      Tab: () => onPick(value),
    };
    if (keys[e.key] && (shown.length || e.key === "Tab")) {
      e.preventDefault();
      keys[e.key]();
      return;
    }
    if (searchable || e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    // No search box: typing jumps to the option that starts with it
    const now = Date.now();
    typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
    const match = shown.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(typed.current.text));
    if (match >= 0) setActive(match);
  }

  const activeId = shown[active] ? `${id}-${active}` : undefined;
  return (
    <>
      {searchable && (
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-zinc-100 bg-white px-3">
          <Search size={14} className="shrink-0 text-zinc-500" aria-hidden />
          <input
            ref={focusable}
            role="combobox"
            aria-label={`Search: ${label}`}
            aria-expanded
            aria-controls={`${id}-list`}
            aria-activedescendant={activeId}
            value={query}
            spellCheck={false}
            placeholder="Search"
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            className="h-10 w-full min-w-0 bg-transparent text-sm text-zinc-900 outline-hidden placeholder:text-zinc-400"
          />
        </div>
      )}
      <div
        id={`${id}-list`}
        ref={(node) => {
          list.current = node;
          if (!searchable) focusable.current = node as typeof focusable.current;
        }}
        role="listbox"
        aria-label={label}
        tabIndex={searchable ? -1 : 0}
        aria-activedescendant={searchable ? undefined : activeId}
        onKeyDown={searchable ? undefined : onKeyDown}
        className="p-1 outline-hidden"
      >
        {shown.map((option, i) => {
          const picked = option.value === value;
          return (
            <div
              key={option.value}
              id={`${id}-${i}`}
              role="option"
              data-option={option.value}
              data-active={i === active}
              aria-selected={picked}
              aria-disabled={option.disabled || undefined}
              onPointerMove={() => !option.disabled && i !== active && setActive(i)}
              onClick={() => !option.disabled && onPick(option.value)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2.5 text-zinc-800",
                size === "sm" ? "min-h-8 text-xs" : "min-h-10 text-sm",
                option.disabled ? "text-zinc-300" : "cursor-pointer",
                i === active && !option.disabled && "bg-zinc-100 text-zinc-900",
                picked && "font-semibold text-zinc-900",
              )}
            >
              <span className="min-w-0 flex-1 truncate" style={option.style}>
                {option.label}
              </span>
              {option.hint && <span className="shrink-0 text-[11px] font-normal text-zinc-500">{option.hint}</span>}
              <Check size={14} className={cn("shrink-0", !picked && "invisible")} aria-hidden />
            </div>
          );
        })}
        {!shown.length && <p className="px-2.5 py-3 text-sm text-zinc-500">Nothing found</p>}
      </div>
    </>
  );
}

/** A dropdown that sends its value with the form around it. */
export function FormDropdown({
  name,
  defaultValue,
  ...props
}: Omit<Props, "value" | "onChange"> & { name: string; defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <Dropdown {...props} value={value} onChange={setValue} />
    </>
  );
}
