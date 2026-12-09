import type { MetadataRoute } from "next";
import { getCatalogue } from "@/lib/catalogue/data";
import { siteUrl } from "@/lib/env";

const STATIC = ["", "/products", "/about", "/capabilities", "/industries", "/process", "/bulk-orders", "/contact", "/quote", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { categories, products } = await getCatalogue();
  return [
    ...STATIC.map((path) => ({ url: `${base}${path}`, changeFrequency: "monthly" as const, priority: path === "" ? 1 : 0.6 })),
    ...categories.map((c) => ({ url: `${base}/products/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${base}/products/${p.categorySlug}/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
