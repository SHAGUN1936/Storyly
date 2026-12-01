// What appears on a template card on hover: the picture darkens towards the bottom, and one glass bar with
// Preview and Use comes up. Its white highlight rests on Use and slides to Preview when that is pointed at.
// Both parts need a parent with the class "group". Keyboard users get them when they reach the card.
// Without a mouse they stay hidden: pressing the card opens its preview, which has its own Use button.

import { Eye, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";

/** The dark fade. Put it last inside the picture. */
export function TemplateShade() {
  return (
    <span
      aria-hidden
      data-shade
      className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-has-focus-visible:opacity-100"
    />
  );
}

const HALF =
  "relative flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[11px] text-[13px] font-medium outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-white";

/** The bar, at the bottom of its parent. Pressing beside it still presses the card. */
export function TemplateButtons({
  name,
  onPreview,
  onUse,
}: {
  name: string;
  onPreview: () => void;
  onUse: () => void;
}) {
  return (
    <div
      data-bar
      className="group/bar pointer-events-none absolute inset-x-2.5 bottom-2.5 translate-y-2 rounded-2xl border border-white/20 bg-zinc-950/45 p-1 opacity-0 shadow-lg shadow-black/30 backdrop-blur-xl transition duration-400 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-has-focus-visible:pointer-events-auto group-has-focus-visible:translate-y-0 group-has-focus-visible:opacity-100 motion-reduce:transition-none"
    >
      <div className="relative grid grid-cols-2">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1/2 translate-x-full rounded-[11px] bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(.3,1.2,.4,1)] group-has-[[data-preview]:focus-visible]/bar:translate-x-0 group-has-[[data-preview]:hover]/bar:translate-x-0 motion-reduce:transition-none"
        />
        <button
          type="button"
          data-preview
          aria-label={`Preview ${name}`}
          onClick={onPreview}
          className={cn(HALF, "text-white hover:text-zinc-950 focus-visible:text-zinc-950")}
        >
          <Eye size={14} aria-hidden />
          Preview
        </button>
        <button
          type="button"
          aria-label={`Use ${name}`}
          onClick={onUse}
          className={cn(
            HALF,
            "text-zinc-950 group-has-[[data-preview]:focus-visible]/bar:text-white group-has-[[data-preview]:hover]/bar:text-white",
          )}
        >
          <PenLine size={14} aria-hidden />
          Use
        </button>
      </div>
    </div>
  );
}
