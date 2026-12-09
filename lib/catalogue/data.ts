import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { PLACEHOLDER_CATALOGUE } from "./placeholder";
import type { Catalogue, EnquiryType, Product } from "./types";

/**
 * The public catalogue: visible categories and products from the database.
 * Falls back to the placeholder catalogue while the database is not connected
 * or has no visible products yet. Cached; refreshed when staff edit products.
 */
export async function getCatalogue(): Promise<Catalogue> {
  "use cache";
  cacheTag("catalogue");
  cacheLife("hours");

  const supabase = createPublicClient();
  if (!supabase) return PLACEHOLDER_CATALOGUE;

  const [cats, prods] = await Promise.all([
    supabase
      .from("product_categories")
      .select("id, slug, name, summary, description, seo_title, seo_description")
      .order("sort_order"),
    supabase
      .from("products")
      .select(
        "slug, name, category_id, summary, description, sourcing, materials, dimensions, printing_options, finishing_options, customization, min_quantity, min_quantity_unit, approved_price, price_currency, price_unit, is_featured, enquiry_type, seo_title, seo_description, product_images (storage_path, alt_text, sort_order, is_placeholder)",
      )
      .order("sort_order"),
  ]);

  if (cats.error || prods.error || !cats.data?.length || !prods.data?.length) {
    if (cats.error || prods.error) console.error("Catalogue query failed", cats.error ?? prods.error);
    return PLACEHOLDER_CATALOGUE;
  }

  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/`;
  const byId = new Map(cats.data.map((c) => [c.id, c]));

  const products: Product[] = prods.data.flatMap((row) => {
    const cat = byId.get(row.category_id);
    if (!cat) return [];
    const images = [...(row.product_images ?? [])]
      .filter((i) => !i.is_placeholder)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((i) => ({ url: base + i.storage_path, alt: i.alt_text || row.name }));
    return [
      {
        slug: row.slug,
        name: row.name,
        categorySlug: cat.slug,
        categoryName: cat.name,
        summary: row.summary,
        description: row.description,
        sourcing: row.sourcing,
        materials: row.materials ?? [],
        dimensions: row.dimensions,
        printingOptions: row.printing_options ?? [],
        finishingOptions: row.finishing_options ?? [],
        customization: row.customization,
        minQuantity: row.min_quantity,
        minQuantityUnit: row.min_quantity_unit,
        price:
          row.approved_price != null && row.price_currency
            ? { amount: Number(row.approved_price), currency: row.price_currency, unit: row.price_unit }
            : null,
        images,
        isFeatured: row.is_featured,
        enquiryType: (row.enquiry_type as EnquiryType | null) ?? "other",
        seoTitle: row.seo_title,
        seoDescription: row.seo_description,
      },
    ];
  });

  return {
    categories: cats.data.map((c) => ({
      slug: c.slug,
      name: c.name,
      summary: c.summary,
      description: c.description,
      seoTitle: c.seo_title,
      seoDescription: c.seo_description,
    })),
    products,
    isPlaceholder: false,
  };
}

export async function getCategory(slug: string) {
  const catalogue = await getCatalogue();
  const category = catalogue.categories.find((c) => c.slug === slug);
  if (!category) return null;
  return { category, products: catalogue.products.filter((p) => p.categorySlug === slug), isPlaceholder: catalogue.isPlaceholder };
}

export async function getProduct(categorySlug: string, productSlug: string) {
  const catalogue = await getCatalogue();
  const product = catalogue.products.find((p) => p.slug === productSlug && p.categorySlug === categorySlug);
  if (!product) return null;
  const related = catalogue.products.filter((p) => p.categorySlug === categorySlug && p.slug !== productSlug).slice(0, 3);
  return { product, related, isPlaceholder: catalogue.isPlaceholder };
}

export const ENQUIRY_TYPE_LABELS: Record<EnquiryType, string> = {
  garment_labels: "Garment labels",
  hang_tags: "Hang tags / clothing tags",
  packaging_box: "Packaging box",
  perfume_packaging: "Perfume packaging",
  pharma_packaging: "Medical / pharmaceutical packaging",
  other: "Something else",
};
