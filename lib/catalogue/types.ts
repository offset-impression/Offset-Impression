export type EnquiryType =
  | "garment_labels"
  | "hang_tags"
  | "packaging_box"
  | "perfume_packaging"
  | "pharma_packaging"
  | "other";

/** null = not yet confirmed by the owner; the site then makes no claim either way. */
export type Sourcing = "in_house" | "partner" | null;

export type Category = {
  slug: string;
  name: string;
  summary: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type ProductImage = { url: string; alt: string };

export type Product = {
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  summary: string | null;
  description: string | null;
  sourcing: Sourcing;
  materials: string[];
  dimensions: string | null;
  printingOptions: string[];
  finishingOptions: string[];
  customization: string | null;
  minQuantity: number | null;
  minQuantityUnit: string | null;
  price: { amount: number; currency: string; unit: string | null } | null;
  images: ProductImage[];
  isFeatured: boolean;
  enquiryType: EnquiryType;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type Catalogue = {
  categories: Category[];
  products: Product[];
  /** true while showing the built-in placeholder catalogue instead of the database. */
  isPlaceholder: boolean;
};
