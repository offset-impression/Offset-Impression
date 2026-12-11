/**
 * Studio renders shipped with the site (public/products/{slug}.webp), shown for a product
 * until staff upload its own photos in the dashboard. Uploaded photos always win.
 */
const STOCK = new Set([
  "printed-folding-cartons",
  "food-and-bakery-boxes",
  "business-cards-and-letterheads",
  "brochures-and-flyers",
  "shop-signboards",
  "banners-and-standees",
  "medicine-cartons",
  "package-inserts-and-leaflets",
  "woven-labels",
  "hang-tags",
  "product-labels-on-rolls",
  "custom-die-cut-stickers",
]);

export function stockImage(slug: string): string | null {
  return STOCK.has(slug) ? `/products/${slug}.webp` : null;
}
