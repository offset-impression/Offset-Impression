export type Category = {
  slug: string;
  name: string;
  description: string | null;
};

export type ProductImage = { url: string; alt: string };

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
