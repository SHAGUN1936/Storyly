// Small sample wishes, drawn in HTML so they stay sharp at any size.
// Each is a @container, so its type scales with the card: <MiniPage design="scrapbook" className="w-64" />

import { Cake, Flower2, Heart, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export type MiniDesign = "single" | "flipbook" | "scrapbook" | "website" | "video" | "story";

/** A dark, softly lit panel holding a white line illustration (where a photo would go). */
function Scene({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden text-white",
        "bg-[radial-gradient(110%_80%_at_30%_15%,#71717a,#27272a_55%,#09090b)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A strip of tape holding a photo down. */
const Tape = ({ className }: { className: string }) => (
  <span className={cn("absolute h-[5cqw] w-[18cqw] bg-zinc-300/80", className)} />
);

const DESIGNS: Record<MiniDesign, React.ReactNode> = {
  single: (
    <div className="flex h-full flex-col items-center justify-center bg-[#f7f6f3] px-[8cqw] text-center text-zinc-900">
      <Cake className="size-[20cqw]" strokeWidth={1.3} />
      <p className="mt-[6cqw] text-[3.2cqw] tracking-[0.35em] text-zinc-500 uppercase">A little wish</p>
      <p className="mt-[4cqw] font-serif text-[12cqw] leading-[1.05]">Happy Birthday</p>
      <div className="mx-auto mt-[5cqw] h-px w-[14cqw] bg-zinc-400" />
      <p className="mt-[5cqw] font-serif text-[4.4cqw] text-zinc-700 italic">Stay this happy, always.</p>
      <span className="mt-[7cqw] rounded-full bg-zinc-900 px-[6cqw] py-[2.2cqw] text-[3.2cqw] font-semibold tracking-widest text-white uppercase">
        Blow the candles
      </span>
    </div>
  ),
  flipbook: (
    <div className="flex h-full items-center justify-center bg-zinc-950 p-[7cqw]">
      <div className="grid h-[74%] w-full grid-cols-2 overflow-hidden rounded-[2cqw] bg-white text-zinc-900 shadow-2xl">
        <div className="flex flex-col justify-center bg-gradient-to-l from-zinc-300 to-white to-35% px-[4cqw]">
          <p className="font-serif text-[7cqw] leading-[1.05] italic">Our little story</p>
          <p className="mt-[3cqw] text-[3cqw] text-zinc-500">Turn the page</p>
        </div>
        <div className="bg-gradient-to-r from-zinc-300 to-white to-35% p-[3cqw]">
          <Scene className="h-full rounded-[1cqw]">
            <Heart className="size-[45%]" strokeWidth={1.4} />
          </Scene>
        </div>
      </div>
    </div>
  ),
  scrapbook: (
    <div className="relative h-full bg-[#e9e4da] text-zinc-900">
      <div className="absolute top-[10cqw] left-[9cqw] w-[56cqw] -rotate-6 bg-white p-[3cqw] pb-[10cqw] shadow-lg">
        <Scene className="aspect-square">
          <Flower2 className="size-[50%]" strokeWidth={1.3} />
        </Scene>
        <Tape className="-top-[2cqw] left-[18cqw] rotate-3" />
      </div>
      <div className="absolute top-[52cqw] right-[7cqw] w-[44cqw] rotate-6 bg-white p-[3cqw] pb-[9cqw] shadow-lg">
        <Scene className="aspect-square">
          <Heart className="size-[48%]" strokeWidth={1.3} />
        </Scene>
        <Tape className="-top-[2cqw] left-[12cqw] -rotate-6" />
      </div>
      <p className="absolute bottom-[9cqw] left-[9cqw] font-serif text-[10cqw] leading-none italic">
        You &amp; me
      </p>
    </div>
  ),
  website: (
    <div className="flex h-full flex-col bg-white text-zinc-900">
      <div className="flex items-center gap-[1.5cqw] border-b border-zinc-200 px-[5cqw] py-[3.5cqw]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-[2.6cqw] rounded-full bg-zinc-300" />
        ))}
        <span className="ml-[3cqw] flex-1 truncate rounded-full bg-zinc-100 px-[3cqw] py-[1cqw] text-[3cqw] text-zinc-500">
          for/your-favourite
        </span>
      </div>
      <Scene className="h-[44%]">
        <p className="font-serif text-[11cqw] italic">For you</p>
      </Scene>
      <div className="flex-1 space-y-[4cqw] px-[7cqw] py-[6cqw]">
        {["Our memories", "A letter", "One surprise"].map((item) => (
          <p key={item} className="flex justify-between border-b border-zinc-200 pb-[2.5cqw] text-[4cqw] font-semibold">
            {item} <span className="text-zinc-400">&rarr;</span>
          </p>
        ))}
      </div>
    </div>
  ),
  video: (
    <div className="relative h-full text-white">
      <Scene className="absolute inset-0">
        <span className="flex size-[24cqw] items-center justify-center rounded-full bg-white text-zinc-900">
          <Play className="ml-[1cqw] size-[10cqw] fill-current" />
        </span>
      </Scene>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-[8cqw]">
        <p className="text-[3.2cqw] tracking-[0.3em] text-white/70 uppercase">Press play</p>
        <p className="mt-[1cqw] font-serif text-[10cqw] leading-none">A film for you</p>
        <div className="mt-[5cqw] h-[1.2cqw] rounded-full bg-white/25">
          <div className="h-full w-[38%] rounded-full bg-white" />
        </div>
      </div>
    </div>
  ),
  story: (
    <div className="flex h-full flex-col bg-zinc-950 p-[6cqw] text-white">
      <div className="flex gap-[1.5cqw]">
        {[1, 0.5, 0].map((done, i) => (
          <span key={i} className="h-[1cqw] flex-1 overflow-hidden rounded-full bg-white/25">
            <span className="block h-full bg-white" style={{ width: `${done * 100}%` }} />
          </span>
        ))}
      </div>
      <p className="mt-auto text-[13cqw] leading-[0.98] font-bold tracking-tight">
        Guess who
        <br />
        <span className="text-zinc-500">misses you?</span>
      </p>
      <span className="mt-[7cqw] self-center rounded-full bg-white px-[7cqw] py-[2.6cqw] text-[3.6cqw] font-semibold text-zinc-900">
        Tap to see
      </span>
    </div>
  ),
};

export function MiniPage({ design, className }: { design: MiniDesign; className?: string }) {
  return (
    <div aria-hidden className={cn("@container aspect-[3/4] overflow-hidden select-none", className)}>
      {DESIGNS[design]}
    </div>
  );
}

/** Sample design shown for a template category when a template has no thumbnail. */
export const CATEGORY_DESIGNS: Record<string, MiniDesign> = {
  "Single Page": "single",
  "Flip Book": "flipbook",
  Scrapbook: "scrapbook",
  Website: "website",
  Video: "video",
  Story: "story",
  Birthday: "single",
  Love: "scrapbook",
  Friendship: "story",
  Sorry: "flipbook",
  "Thank You": "single",
  Memories: "flipbook",
  Greeting: "single",
};
