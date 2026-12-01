"use client";

// The site's own date picker. Values are "YYYY-MM-DD".
//
//   <DatePicker label="Date" value={date} onChange={setDate} min={today()} />
//
// Opens beside the field, or as a sheet from the bottom on phones. Month and year can be picked directly.
// Keyboard: arrows move by day or week, Page Up/Down by month (with Shift, by year), Enter picks, Escape closes.

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatEventDate, today } from "@/lib/page-rules";
import { cn } from "@/lib/utils";
import { Dropdown } from "./dropdown";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(Date.UTC(2024, i, 1)).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" }),
);
const PANEL = { width: 320, height: 400, gap: 6 };

// Everything is UTC, so a day never shifts with the visitor's time zone
const toDate = (value: string) => new Date(`${value}T00:00:00Z`);
const toValue = (date: Date) => date.toISOString().slice(0, 10);
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(toDate(value).getTime());
const addDays = (value: string, days: number) => {
  const date = toDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return toValue(date);
};
/** The same day in another month, or that month's last day: 31 January + 1 -> 28 February. */
const addMonths = (value: string, months: number) => {
  const date = toDate(value);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return toValue(date);
};
const longDate = (value: string) =>
  toDate(value).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

type Props = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  min?: string;
  max?: string;
  placeholder?: string;
};

export function DatePicker({ value, onChange, label, min, max, placeholder = "Choose a date" }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const chosen = isDate(value);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${chosen ? longDate(value) : placeholder}`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-3 text-left text-sm outline-hidden hover:border-zinc-400 focus-visible:border-zinc-900",
          open && "border-zinc-900",
        )}
      >
        <span className={cn("truncate", chosen ? "text-zinc-900" : "text-zinc-400")}>
          {chosen ? formatEventDate(value) : placeholder}
        </span>
        <CalendarDays size={17} className="shrink-0 text-zinc-500" aria-hidden />
      </button>
      {open && (
        <Calendar
          anchor={trigger}
          label={label}
          value={chosen ? value : ""}
          min={min ?? "1920-01-01"}
          max={max ?? addMonths(today(), 120)}
          onClose={close}
          onPick={(picked) => {
            onChange(picked);
            close();
          }}
        />
      )}
    </>
  );
}

function Calendar({
  anchor,
  label,
  value,
  min,
  max,
  onPick,
  onClose,
}: {
  anchor: React.RefObject<HTMLButtonElement | null>;
  label: string;
  value: string;
  min: string;
  max: string;
  onPick: (value: string) => void;
  onClose: () => void;
}) {
  const clamp = (date: string) => (date < min ? min : date > max ? max : date);
  /** The day the keyboard is on. Its month is the one shown. */
  const [day, setDay] = useState(() => clamp(value || today()));
  const [place, setPlace] = useState({ left: 0, top: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  /** Only the keyboard (and opening) moves focus into the grid, so the month and year menus keep theirs. */
  const focusDay = useRef(true);
  const titleId = useId();
  const now = today();

  const [year, month] = day.split("-").map(Number);
  const first = `${day.slice(0, 8)}01`;
  const start = addDays(first, -toDate(first).getUTCDay());
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const minYear = Number(min.slice(0, 4));
  const maxYear = Number(max.slice(0, 4));

  // Beside the field: below it, or above when there is no room. Phones use the bottom sheet instead.
  useLayoutEffect(() => {
    function move() {
      const box = anchor.current?.getBoundingClientRect();
      if (!box) return;
      const below = box.bottom + PANEL.gap;
      const fits = below + PANEL.height <= window.innerHeight;
      const top = fits ? below : Math.max(8, box.top - PANEL.gap - PANEL.height);
      const left = Math.max(8, Math.min(box.left, window.innerWidth - PANEL.width - 8));
      setPlace({ left, top });
    }
    move();
    window.addEventListener("resize", move);
    window.addEventListener("scroll", move, true);
    return () => {
      window.removeEventListener("resize", move);
      window.removeEventListener("scroll", move, true);
    };
  }, [anchor]);

  useEffect(() => {
    if (focusDay.current) grid.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus();
    focusDay.current = false;
  }, [day]);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node;
      // The field's own click already closes it
      // The month and year lists open in a layer of their own
      const inList = (target as Element).closest?.("[data-popover]");
      if (!inList && !panel.current?.contains(target) && !anchor.current?.contains(target)) onClose();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [anchor, onClose]);

  function onGridKey(e: React.KeyboardEvent) {
    const weekday = toDate(day).getUTCDay();
    const next: Record<string, () => string> = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -weekday),
      End: () => addDays(day, 6 - weekday),
      PageUp: () => addMonths(day, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(day, e.shiftKey ? 12 : 1),
    };
    if (!next[e.key]) return;
    e.preventDefault();
    focusDay.current = true;
    setDay(clamp(next[e.key]()));
  }

  function onPanelKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation(); // keep a dialog behind the calendar open
      onClose();
    }
    if (e.key !== "Tab") return;
    // Focus stays inside until a day is picked or the calendar is closed
    const stops = panel.current!.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"])');
    const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement !== edge) return;
    e.preventDefault();
    (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
  }

  const arrow =
    "flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-900 disabled:pointer-events-none disabled:opacity-30 sm:size-9";
  const menu = "h-9 text-sm font-semibold sm:h-9";

  return createPortal(
    <>
      <div className="fixed inset-0 z-[109] bg-zinc-950/40 sm:hidden" aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onPanelKey}
        style={{ "--left": `${place.left}px`, "--top": `${place.top}px` } as React.CSSProperties}
        className="fixed inset-x-0 bottom-0 z-[110] animate-fade-in rounded-t-2xl border border-zinc-200 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl sm:inset-x-auto sm:top-(--top) sm:bottom-auto sm:left-(--left) sm:w-80 sm:rounded-2xl sm:p-3"
      >
        <p id={titleId} className="mb-2 text-sm font-medium text-zinc-500 sm:sr-only">
          {label}
        </p>

        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            aria-label="Previous month"
            disabled={addDays(first, -1) < min}
            onClick={() => setDay(clamp(addMonths(day, -1)))}
            className={arrow}
          >
            <ChevronLeft size={18} aria-hidden />
          </button>
          <div className="flex min-w-0 items-center">
            <Dropdown
              quiet
              size="sm"
              label="Month"
              value={String(month)}
              onChange={(m) => setDay(clamp(addMonths(day, Number(m) - month)))}
              options={MONTHS.map((name, i) => {
                const prefix = `${year}-${String(i + 1).padStart(2, "0")}`;
                const disabled = prefix < min.slice(0, 7) || prefix > max.slice(0, 7);
                return { value: String(i + 1), label: name, disabled };
              })}
              className={menu}
            />
            <Dropdown
              quiet
              size="sm"
              label="Year"
              value={String(year)}
              onChange={(y) => setDay(clamp(addMonths(day, (Number(y) - year) * 12)))}
              options={Array.from({ length: maxYear - minYear + 1 }, (_, i) => {
                const option = String(maxYear - i);
                return { value: option, label: option };
              })}
              className={menu}
            />
          </div>
          <button
            type="button"
            aria-label="Next month"
            disabled={addMonths(first, 1) > max}
            onClick={() => setDay(clamp(addMonths(day, 1)))}
            className={arrow}
          >
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>

        <div ref={grid} role="grid" aria-label={`${MONTHS[month - 1]} ${year}`} onKeyDown={onGridKey} className="mt-2">
          <div role="row" className="grid grid-cols-7">
            {WEEKDAYS.map((name) => (
              <span
                key={name}
                role="columnheader"
                aria-label={name}
                className="py-1.5 text-center text-xs font-medium text-zinc-500"
              >
                {name.slice(0, 2)}
              </span>
            ))}
          </div>
          {Array.from({ length: 6 }, (_, week) => (
            <div key={week} role="row" className="grid grid-cols-7">
              {days.slice(week * 7, week * 7 + 7).map((date) => {
                const picked = date === value;
                return (
                  <button
                    key={date}
                    type="button"
                    role="gridcell"
                    data-day={date}
                    tabIndex={date === day ? 0 : -1}
                    disabled={date < min || date > max}
                    aria-selected={picked}
                    aria-current={date === now ? "date" : undefined}
                    aria-label={longDate(date)}
                    onClick={() => onPick(date)}
                    className={cn(
                      "mx-auto flex size-11 items-center justify-center rounded-full text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900 disabled:pointer-events-none disabled:text-zinc-300 sm:size-10",
                      date.slice(0, 7) === day.slice(0, 7) ? "text-zinc-900" : "text-zinc-400",
                      date === now && "font-bold ring-1 ring-zinc-300 ring-inset",
                      picked ? "bg-zinc-900 font-semibold text-white" : "hover:bg-zinc-100",
                    )}
                  >
                    {Number(date.slice(8))}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-zinc-100 pt-2">
          <button
            type="button"
            disabled={now < min || now > max}
            onClick={() => onPick(now)}
            className="h-9 rounded-lg px-3 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:invisible"
          >
            Today
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
          >
            Cancel
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}
