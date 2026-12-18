import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  partialPrefetching: true,
  images: { qualities: [75, 90], minimumCacheTTL: 2678400 },
  async redirects() {
    // v1 called the experience page "Path".
    return [{ source: "/path", destination: "/experience", permanent: true }];
  },
  async headers() {
    // Screens and the projection rarely change; a month of caching, revalidated in the background.
    return [
      { source: "/screens/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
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
