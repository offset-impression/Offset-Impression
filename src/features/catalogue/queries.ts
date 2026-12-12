import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { publicEnv } from "@/lib/env/public";
import { createPublicClient } from "@/lib/supabase/public";

import { stockImage } from "./stock-images";
import type { Catalogue, Product } from "./types";

/**
 * The six service lines defined by OFFSET IMPRESSION (docs/01 CAT-1). Shown only if the
 * database cannot be reached, so the site never breaks; no products are invented.
 */
const FALLBACK: Catalogue = {
  categories: [
    { slug: "packaging-studio", name: "Packaging Studio", description: null },
    { slug: "commercial-print-studio", name: "Commercial Print Studio", description: null },
    { slug: "panaflex-printing", name: "Panaflex Printing", description: null },
    {
      slug: "medical-pharmaceutical-cartons",
      name: "Medical and Pharmaceutical Cartons",
      description: null,
    },
    { slug: "garment-labels", name: "Garment Labels", description: null },
    { slug: "sticker-product-labels", name: "Sticker and Product Labels", description: null },
  ],
  products: [],
  isFallback: true,
};

const SAMPLE_PREFIX = "[DEV SAMPLE]";

/**
 * Active categories and products (RLS hides inactive ones from the anonymous client).
 * Cached; tag "catalogue" is revalidated when staff edit the catalogue (Milestone 3).
 */
export async function getCatalogue(): Promise<Catalogue> {
  "use cache";
  cacheTag("catalogue");
  cacheLife("hours");

  const supabase = createPublicClient();
  const [cats, prods] = await Promise.all([
    supabase
      .from("service_categories")
      .select("id, slug, name, description")
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("products")
      .select("slug, name, summary, description, image_paths, category_id")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  if (cats.error || prods.error || !cats.data.length) {
    console.error("Catalogue query failed", cats.error ?? prods.error ?? "no categories");
    return FALLBACK;
  }

  const imageBase = `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalogue/`;
  const byId = new Map(cats.data.map((c) => [c.id, c]));

  const products: Product[] = prods.data.flatMap((row) => {
    const category = byId.get(row.category_id);
    if (!category) return [];
    const isSample = row.name.startsWith(SAMPLE_PREFIX);
    return [
      {
        slug: row.slug,
        name: isSample ? row.name.slice(SAMPLE_PREFIX.length).trim() : row.name,
        categorySlug: category.slug,
        categoryName: category.name,
        summary: row.summary,
        description: row.description,
        images: productImages(row.slug, row.name, row.image_paths, imageBase),
        isSample,
      },
    ];
  });

  return {
    categories: cats.data.map(({ slug, name, description }) => ({ slug, name, description })),
    products,
    isFallback: false,
  };
}

function productImages(slug: string, name: string, paths: string[], imageBase: string) {
  if (paths.length > 0) {
    return paths.map((path) => ({
      url: imageBase + path.split("/").map(encodeURIComponent).join("/"),
      alt: name,
    }));
  }
  const stock = stockImage(slug);
  return stock ? [{ url: stock, alt: name, stock: true }] : [];
}

export async function getCategory(slug: string) {
  const catalogue = await getCatalogue();
  const category = catalogue.categories.find((c) => c.slug === slug);
  if (!category) return null;
  return {
    category,
    products: catalogue.products.filter((p) => p.categorySlug === slug),
  };
}

export async function getProduct(slug: string) {
  const catalogue = await getCatalogue();
  const product = catalogue.products.find((p) => p.slug === slug);
  if (!product) return null;
  const related = catalogue.products
    .filter((p) => p.categorySlug === product.categorySlug && p.slug !== slug)
    .slice(0, 3);
  return { product, related };
}
