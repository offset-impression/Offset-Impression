export type Category = {
  slug: string;
  name: string;
  description: string | null;
};

/** `stock` marks our illustrative render, shown until real photos are uploaded. */
export type ProductImage = { url: string; alt: string; stock?: boolean };

export type Product = {
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  summary: string | null;
  description: string | null;
  images: ProductImage[];
  /** Development seed products ("[DEV SAMPLE] …") are labelled as samples on the site. */
  isSample: boolean;
};

export type Catalogue = {
  categories: Category[];
  products: Product[];
  /** true when the database could not be reached and the built-in category list is shown. */
  isFallback: boolean;
};
