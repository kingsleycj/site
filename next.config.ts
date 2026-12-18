import type { NextConfig } from "next";
import { openSourceSlugs, projectSlugs } from "./content/projects.ts";

const nextConfig: NextConfig = {
  cacheComponents: true,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  partialPrefetching: true,
  images: { qualities: [75, 90], minimumCacheTTL: 2678400 },
  async redirects() {
    // v1 called the experience page "Path".
    return [
      { source: "/path", destination: "/experience", permanent: true },
      // Open-source projects moved off the reel into their own section on /work.
      ...openSourceSlugs.map((slug) => ({ source: `/work/${slug}`, destination: `/work#${slug}`, permanent: false })),
    ];
  },
  async rewrites() {
    // Unknown project slugs go to a path that doesn't exist, so they get a real 404 rather than
    // a 200 with the not-found page (params are read inside Suspense under Cache Components).
    return {
      beforeFiles: [{ source: `/work/:slug((?!(?:${projectSlugs.join("|")})$)[^/]+)`, destination: "/__dead-air" }],
    };
  },
  async headers() {
    // Screens and the projection rarely change; a month of caching, revalidated in the background.
    return [
      { source: "/screens/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      // Talkback's emails load the site's fonts where a mail client allows web fonts (Apple Mail).
      { source: "/fonts/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
