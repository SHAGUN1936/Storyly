"use client";

// One published template in the Marketplace grid. Pressing it opens its preview. Preview and Use, shown on hover,
// open in popups;
// visitors can preview, and are sent to sign up when they choose Use.
// Templates without a thumbnail show a sample design for their category.

import { TemplateButtons, TemplateShade } from "@/components/app/template-buttons";
import { useTemplatePopup } from "@/components/app/template-popup";
import { CATEGORY_DESIGNS, MiniPage } from "@/components/site/landing/mini-pages";
import { Tilt } from "@/components/ui/motion";
import type { TemplateCardData } from "@/lib/template-card";

export function MarketplaceCard({ template, signedIn }: { template: TemplateCardData; signedIn: boolean }) {
  const { open, popup } = useTemplatePopup(template, signedIn);

  return (
    <div className="group flex h-full flex-col">
      <Tilt className="relative flex-1">
        <button type="button" onClick={() => open("preview")} className="flex w-full flex-col text-left">
          <div className="relative aspect-4/5 overflow-hidden rounded-3xl bg-zinc-100">
            {template.thumbnailUrl ? (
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
                className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <MiniPage
                  design={CATEGORY_DESIGNS[template.category] ?? "invite"}
                  className="w-[62%] rounded-xl shadow-xl shadow-zinc-900/20 transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:-rotate-2"
                />
              </div>
            )}
            <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-zinc-700 backdrop-blur">
              {template.category}
            </span>
            <TemplateShade />
          </div>
          <div className="mt-4 px-1">
            <h3 className="font-semibold text-zinc-900">
              {template.name}
              <span className="sr-only">: preview</span>
            </h3>
            {template.description && <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{template.description}</p>}
          </div>
        </button>
        <div className="pointer-events-none absolute inset-x-0 top-0 aspect-4/5">
          <TemplateButtons name={template.name} onPreview={() => open("preview")} onUse={() => open("use")} />
        </div>
      </Tilt>
      {popup}
    </div>
  );
}
