import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Tells the browser what our pages may load and where they may send things ("Content-Security-Policy").
// Even if someone managed to sneak code or a picture into a page, it couldn't send your data to another site.
// 'unsafe-inline' stays, because Next.js puts small scripts in its pages and only a page that's built anew for every
// visitor could mark them as ours. So this is a second wall: the first is that we never show HTML from users or AI.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`, // React's error messages in development need eval
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'", // no other site may show ForgeSpace inside itself and trick you into clicking
  // Signing in before our JavaScript has loaded is a normal form, and browsers check every stop on its way to Google.
  `form-action 'self' ${process.env.NEXT_PUBLIC_SUPABASE_URL} https://accounts.google.com`,
].join("; ");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: { bodySizeLimit: "4mb" }, // the text of a big PDF. Vercel allows 4.5 MB.
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" }, // believe our file types, don't guess
          { key: "X-Frame-Options", value: "DENY" }, // frame-ancestors for old browsers
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // links to other sites don't reveal the page
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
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
