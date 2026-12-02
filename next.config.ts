import type { NextConfig } from "next";

// Security headers on every page.
const securityHeaders = [
  // Browsers must not guess a file's type and run it as something else.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites can't show this site inside a frame (protects against clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Links to other sites only reveal the domain, not the full page address.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site uses none of these, so they are switched off for it and anything embedded in it.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
