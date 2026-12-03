import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This folder is the project root (there are other package-lock.json files higher up on this PC).
  outputFileTracingRoot: __dirname,
  // Lets a build run next to the dev server with its own output folder (NEXT_DIST_DIR=.next-build)
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Hide the small "N" Next.js badge shown in development
  devIndicators: false,
  // Server-only packages that ship native binaries; keep them out of the bundle.
  serverExternalPackages: ["fluent-ffmpeg", "@ffmpeg-installer/ffmpeg"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  // The designs' pictures stay on the phone for a week
  async headers() {
    const headers = [
      { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
      // Pages run in a sandbox with no origin of their own, and use some of these public pictures in 3D and as masks
      { key: "Access-Control-Allow-Origin", value: "*" },
    ];
    return ["/cute/:file*", "/diary/:file*"].map((source) => ({ source, headers }));
  },
  // Old addresses that people may have bookmarked
  async redirects() {
    return [
      { source: "/landing", destination: "/", permanent: true },
      { source: "/liked", destination: "/my-videos?filter=liked", permanent: false },
      // The feedback form used to be a tab of the customer stories page
      { source: "/stories/share", destination: "/stories", permanent: false },
      // Password emails first had a link to this page. Now they have a code, typed on the other one
      { source: "/reset-password", destination: "/forgot-password", permanent: false },
    ];
  },
  experimental: {
    // Photo/video uploads go through server actions and route handlers
    serverActions: { bodySizeLimit: "100mb" },
  },
};

export default nextConfig;
