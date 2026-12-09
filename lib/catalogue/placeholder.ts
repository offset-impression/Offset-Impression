import type { Catalogue, Category, EnquiryType, Product, Sourcing } from "./types";

/**
 * PLACEHOLDER CATALOGUE, shown only until the owner adds real products.
 * Built strictly from the owner's brief: product names and plain descriptions of
 * what each product type is. No specifications, minimums, prices or
 * manufacturing claims. Sourcing is unknown (null) except where the brief says so.
 */
const categories: Category[] = [
  {
    slug: "garment-branding",
    name: "Garment branding",
    summary: "Labels, hang tags and clothing tags that carry your brand.",
    description: null,
    seoTitle: "Garment labels & hang tags in Karachi",
    seoDescription: "Garment labels, hang tags and clothing tags for apparel brands and manufacturers. Request a quotation from Offset Impression, Karachi.",
  },
  {
    slug: "packaging",
    name: "Packaging",
    summary: "Custom printed boxes for products, perfume and pharmaceuticals.",
    description: null,
    seoTitle: "Custom packaging boxes in Karachi",
    seoDescription: "Custom packaging boxes, perfume packaging and pharmaceutical packaging. Request a quotation from Offset Impression, Karachi.",
  },
  {
    slug: "other-printing",
    name: "Other printing",
    summary: "Other printing and packaging, arranged through our production partners.",
    description: null,
    seoTitle: "Printing services in Karachi",
    seoDescription: "Other printing and packaging products arranged through production partners. Request a quotation from Offset Impression, Karachi.",
  },
];

function p(
  categorySlug: string,
  slug: string,
  name: string,
  summary: string,
  enquiryType: EnquiryType,
  opts: { sourcing?: Sourcing; featured?: boolean } = {},
): Product {
  const category = categories.find((c) => c.slug === categorySlug)!;
  return {
    slug,
    name,
    categorySlug,
    categoryName: category.name,
    summary,
    description: null,
    sourcing: opts.sourcing ?? null,
    materials: [],
    dimensions: null,
    printingOptions: [],
    finishingOptions: [],
    customization: null,
    minQuantity: null,
    minQuantityUnit: null,
    price: null,
    images: [],
    isFeatured: opts.featured ?? false,
    enquiryType,
    seoTitle: null,
    seoDescription: null,
  };
}

const products: Product[] = [
  p("garment-branding", "garment-labels", "Garment labels", "Labels sewn into clothing to show your brand, size and care details.", "garment_labels", { featured: true }),
  p("garment-branding", "hang-tags", "Hang tags", "Card tags attached to garments, carrying your brand, price and product details.", "hang_tags", { featured: true }),
  p("garment-branding", "clothing-tags", "Clothing tags", "Tags for clothing in the size, shape and finish your brand needs.", "hang_tags"),
  p("packaging", "custom-packaging-boxes", "Custom packaging boxes", "Printed boxes made to your product's dimensions and design.", "packaging_box", { featured: true }),
  p("packaging", "perfume-packaging", "Perfume packaging", "Boxes and outer packaging for perfume and fragrance products.", "perfume_packaging", { featured: true }),
  p("packaging", "pharmaceutical-packaging", "Medical & pharmaceutical packaging", "Cartons and packaging for medical and pharmaceutical products.", "pharma_packaging"),
  p("packaging", "product-boxes", "Product boxes", "Retail boxes that protect and present your product.", "packaging_box"),
  p("other-printing", "other-printing-packaging", "Other printing & packaging", "Tell us what you need. We arrange other printed items through our production partners.", "other", { sourcing: "partner" }),
];

export const PLACEHOLDER_CATALOGUE: Catalogue = { categories, products, isPlaceholder: true };
