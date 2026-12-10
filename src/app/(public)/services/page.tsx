import type { Metadata } from "next";
import Link from "next/link";

import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";
import { ProductCard } from "@/components/site/product-card";
import { Accent, PageHero } from "@/components/site/section";
import { Container } from "@/components/ui/container";
import { getCatalogue } from "@/features/catalogue/queries";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Packaging, commercial print, panaflex printing, medical and pharmaceutical cartons, garment labels and sticker labels from Offset Impression, Karachi.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const catalogue = await getCatalogue();
  return (
    <>
      <PageHero
        art="carton"
        eyebrow="Services"
        title={
          <>
            Everything we do, <Accent>in one place.</Accent>
          </>
        }
        intro="Every order is made to your requirements, so prices are given in a quotation. Choose a service to see more, then request a quote."
      >
        <nav aria-label="Services" className="flex flex-wrap gap-2">
          {catalogue.categories.map((c) => (
            <Link
              key={c.slug}
              href={`#${c.slug}`}
              className="rounded-full border border-rule px-4 py-2 text-sm hover:border-ink"
            >
              {c.name}
            </Link>
          ))}
        </nav>
      </PageHero>
      {catalogue.categories.map((cat) => {
        const items = catalogue.products.filter((p) => p.categorySlug === cat.slug);
        return (
          <section
            key={cat.slug}
            id={cat.slug}
            aria-labelledby={`${cat.slug}-title`}
            className="scroll-mt-24 border-b border-rule py-16 md:py-24"
          >
            <Container>
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 id={`${cat.slug}-title`} className="text-headline font-semibold">
                    {cat.name}
                  </h2>
                  {cat.description && (
                    <p className="mt-3 max-w-xl text-graphite">{cat.description}</p>
                  )}
                </div>
                <Link
                  href={`/services/${cat.slug}`}
                  className="text-sm font-medium text-copper hover:underline"
                >
                  View {cat.name} →
                </Link>
              </div>
              {items.length > 0 ? (
                <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((p) => (
                    <ProductCard key={p.slug} product={p} />
                  ))}
                </div>
              ) : (
                <p className="text-sm">
                  <Missing what={`products for ${cat.name}`} />
                </p>
              )}
            </Container>
          </section>
        );
      })}
      <QuoteCta />
    </>
  );
}
