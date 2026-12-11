import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const clientDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  images: {
    dangerouslyAllowSVG: true,
    remotePatterns: [
      { protocol: "https", hostname: "**.amazonaws.com" },
      { protocol: "https", hostname: "**.cloudfront.net" },
      { protocol: "https", hostname: "**.r2.dev" },
    ],
  },
  async headers() {
    const baseSecurityHeaders = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ];
    const noindexHeader = {
      key: "X-Robots-Tag",
      value: "noindex, nofollow, noarchive",
    };

    return [
      { source: "/(.*)", headers: baseSecurityHeaders },
      { source: "/admin/:path*", headers: [noindexHeader] },
      { source: "/account/:path*", headers: [noindexHeader] },
      { source: "/checkout/:path*", headers: [noindexHeader] },
      { source: "/login/:path*", headers: [noindexHeader] },
    ];
  },
  turbopack: {
    root: clientDir,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
