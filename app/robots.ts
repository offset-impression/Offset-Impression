import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/account", "/admin", "/auth", "/design-system", "/login", "/register"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
