import type { MetadataRoute } from "next";
import { getCatalogue } from "@/features/catalogue/queries";
import { AUDIENCES } from "@/features/marketing/audiences";
import { publicEnv } from "@/lib/env/public";

const STATIC = [
  "",
  "/services",
  "/about",
  "/capabilities",
  "/industries",
  "/export",
  "/work",
  "/box-studio",
  ...AUDIENCES.map((a) => `/for/${a.slug}`),
  "/process",
  "/bulk-orders",
  "/custom-quote",
  "/contact",
  "/quote",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = publicEnv.NEXT_PUBLIC_SITE_URL;
  const { categories, products } = await getCatalogue();
  return [
    ...STATIC.map((path) => ({
      url: `${base}${path}`,
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.6,
    })),
    ...categories.map((c) => ({
      url: `${base}/services/${c.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products
      .filter((p) => !p.isSample)
      .map((p) => ({
        url: `${base}/products/${p.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
  ];
}
