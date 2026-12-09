import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { ProductCard } from "@/components/site/product-card";
import { Accent, PageHero } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { PlaceholderBanner } from "@/components/site/missing";
import { getCatalogue } from "@/lib/catalogue/data";

export const metadata: Metadata = {
  title: "Products: garment labels, hang tags & packaging boxes",
  description: "Browse garment labels, hang tags, clothing tags, custom packaging boxes, perfume and pharmaceutical packaging from Offset Impression, Karachi.",
  alternates: { canonical: "/products" },
};

export default async function ProductsPage() {
  const catalogue = await getCatalogue();
  return (
    <>
      {catalogue.isPlaceholder && <PlaceholderBanner>Preview: product details and photos are placeholders.</PlaceholderBanner>}
      <PageHero eyebrow="Products" title={<>Everything we make, <Accent>in one place.</Accent></>}
        intro="Every order is made to your requirements, so prices are given in a quotation. Choose a product to see the options, then request a quote.">
        <nav aria-label="Product categories" className="flex flex-wrap gap-2">
          {catalogue.categories.map((c) => (
            <Link key={c.slug} href={`#${c.slug}`} className="rounded-full border border-rule px-4 py-2 text-sm hover:border-ink">{c.name}</Link>
          ))}
        </nav>
      </PageHero>
      {catalogue.categories.map((cat) => {
        const items = catalogue.products.filter((p) => p.categorySlug === cat.slug);
        if (items.length === 0) return null;
        return (
          <section key={cat.slug} id={cat.slug} className="scroll-mt-24 border-b border-rule py-16 md:py-24">
            <Container>
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-headline font-semibold">{cat.name}</h2>
                  {cat.summary && <p className="mt-3 max-w-xl text-graphite">{cat.summary}</p>}
                </div>
                <Link href={`/products/${cat.slug}`} className="text-sm font-medium text-copper hover:underline">View category →</Link>
              </div>
              <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((p) => <ProductCard key={p.slug} product={p} />)}
              </div>
            </Container>
          </section>
        );
      })}
      <QuoteCta />
    </>
  );
}
