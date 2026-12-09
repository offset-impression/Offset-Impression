import type { NextConfig } from "next";

import { parsePublicEnv } from "./src/lib/env/schema";

// Fail fast (dev server and build) when required public environment variables are missing.
const publicEnv = parsePublicEnv(process.env);
const supabaseUrl = new URL(publicEnv.NEXT_PUBLIC_SUPABASE_URL);

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // A full Content-Security-Policy is added in Milestone 10 once all origins are known.
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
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
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
