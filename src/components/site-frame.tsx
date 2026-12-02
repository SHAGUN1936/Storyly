// Shows an imported page inside a sandboxed iframe.
// The sandbox has no "allow-same-origin", so the page's scripts run but can't read
// this site's cookies, storage or pages.

import { useMemo } from "react";
import { withBranding } from "@/lib/branding";
import { withNoDownload } from "@/lib/no-download";
import { cn } from "@/lib/utils";
import { withLightVideos } from "@/lib/video";

export function SiteFrame({
  html,
  title,
  className,
  ref,
}: {
  html: string;
  title: string;
  className?: string;
  ref?: React.Ref<HTMLIFrameElement>;
}) {
  const page = useMemo(() => withBranding(withNoDownload(withLightVideos(html))), [html]);
  return (
    <iframe
      ref={ref}
      srcDoc={page}
      title={title}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
      // Full screen only (for videos). Never add the microphone, camera or sensors: any template's code runs here
      allow="fullscreen *"
      referrerPolicy="no-referrer"
      loading="lazy"
      className={cn("block size-full border-0 bg-white", className)}
    />
  );
}
