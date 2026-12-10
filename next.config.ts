import type { NextConfig } from "next";

import { parsePublicEnv, siteUrlFrom } from "./src/lib/env/schema";

// On Vercel, fill in the site address from the project's production domain if it was not set.
const siteUrl = siteUrlFrom(process.env);
if (siteUrl) process.env.NEXT_PUBLIC_SITE_URL = siteUrl;

// Fail fast (dev server and build) when required public environment variables are missing.
const publicEnv = parsePublicEnv(process.env);
const supabaseUrl = new URL(publicEnv.NEXT_PUBLIC_SUPABASE_URL);

const isDev = process.env.NODE_ENV !== "production";
const isPreview = process.env.VERCEL_ENV === "preview";
const supabaseOrigin = supabaseUrl.origin;
const supabaseSocket = supabaseOrigin.replace(/^http/, "ws");
const TURNSTILE = "https://challenges.cloudflare.com";
const VERCEL_LIVE = isPreview ? " https://vercel.live" : "";

/**
 * Content-Security-Policy. Pages are partly prerendered, so inline scripts cannot carry a
 * per-request nonce; 'unsafe-inline' is allowed for scripts, but scripts may only load from
 * this site and the spam check (Turnstile), and the app may only talk to Supabase.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${TURNSTILE}${VERCEL_LIVE}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}${VERCEL_LIVE}`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseOrigin} ${supabaseSocket}${VERCEL_LIVE}`,
  `frame-src ${TURNSTILE}${VERCEL_LIVE}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(supabaseUrl.protocol === "https:" ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Make the (possibly filled-in) site address available to the browser and server code.
  env: { NEXT_PUBLIC_SITE_URL: publicEnv.NEXT_PUBLIC_SITE_URL },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // Patchy mobile data: navigations and form submissions wait and retry instead of failing.
    useOffline: true,
  },
  images: {
    // Product photos come from the public "catalogue" storage bucket.
    remotePatterns: [
      {
        protocol: supabaseUrl.protocol === "http:" ? "http" : "https",
        hostname: supabaseUrl.hostname,
        port: supabaseUrl.port,
        pathname: "/storage/v1/object/public/catalogue/**",
      },
    ],
    // Local Supabase runs on 127.0.0.1; allow it only in development builds pointed at it.
    dangerouslyAllowLocalIP: supabaseUrl.hostname === "127.0.0.1",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
