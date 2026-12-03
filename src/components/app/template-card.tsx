"use client";

// A template in a grid: thumbnail (or preview video, or a sample design for its category),
// name, category and a like button. Pressing it opens its preview. On hover it leans towards the mouse,
// darkens, and shows Preview and Use, which open in popups.

import { Heart } from "lucide-react";
import { CATEGORY_DESIGNS, MiniPage } from "@/components/site/landing/mini-pages";
import { Tilt } from "@/components/ui/motion";
import { useLikedTemplates } from "@/hooks/use-liked-templates";
import type { TemplateCardData } from "@/lib/template-card";
import { cn } from "@/lib/utils";
import { TemplateButtons, TemplateShade } from "./template-buttons";
import { useTemplatePopup } from "./template-popup";

export function TemplateCard({ template }: { template: TemplateCardData }) {
  const { isLiked, toggle } = useLikedTemplates();
  const liked = isLiked(template.id);
  const { open, popup } = useTemplatePopup(template, true);

  return (
    <div className="group">
      <Tilt className="relative">
        <button
          type="button"
          onClick={() => open("preview")}
          aria-label={`Preview ${template.name}`}
          className="block w-full text-left"
        >
          <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-zinc-100 shadow-sm transition-shadow duration-300 group-hover:shadow-2xl group-hover:shadow-zinc-900/20">
            {template.thumbnailUrl ? (
              // Cloudinary already serves sized thumbnails
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={template.thumbnailUrl}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            ) : template.previewVideoUrl ? (
              <video
                src={template.previewVideoUrl}
                muted
                playsInline
                preload="metadata"
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <MiniPage
                  design={CATEGORY_DESIGNS[template.category] ?? "single"}
                  className="w-[66%] rounded-xl shadow-xl shadow-zinc-900/20"
                />
              </div>
            )}
            <TemplateShade />
          </div>
          <div className="mt-3 px-1">
            <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">{template.category}</p>
            <p className="mt-0.5 truncate font-semibold text-zinc-900">{template.name}</p>
          </div>
        </button>
        <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[3/4]">
          <TemplateButtons name={template.name} onPreview={() => open("preview")} onUse={() => open("use")} />
        </div>
        <button
          type="button"
          onClick={() => toggle(template)}
          aria-pressed={liked}
          aria-label={liked ? `Unlike ${template.name}` : `Like ${template.name}`}
          className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-full border border-transparent bg-white/90 text-zinc-900 shadow-sm backdrop-blur-md transition duration-300 group-hover:border-white/20 group-hover:bg-zinc-950/45 group-hover:text-white hover:scale-110 active:scale-90"
        >
          <Heart size={16} className={cn("transition", liked && "scale-110 fill-current")} aria-hidden />
        </button>
      </Tilt>
      {popup}
    </div>
  );
}
