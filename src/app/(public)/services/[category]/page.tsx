import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";
import { ProductCard } from "@/components/site/product-card";
import { PageHero } from "@/components/site/section";
import { LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getCatalogue, getCategory } from "@/features/catalogue/queries";

export async function generateStaticParams() {
  const { categories } = await getCatalogue();
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/services/[category]">): Promise<Metadata> {
  const { category } = await params;
  const data = await getCategory(category);
  if (!data) return {};
  return {
    title: `${data.category.name} in Karachi`,
    description:
      data.category.description ??
      `${data.category.name} from Offset Impression, Karachi. Request a quotation.`,
    alternates: { canonical: `/services/${category}` },
  };
}

export default async function CategoryPage({ params }: PageProps<"/services/[category]">) {
  const { category } = await params;
  const data = await getCategory(category);
  if (!data) notFound();
  const { category: cat, products } = data;

  return (
    <>
      <PageHero
        art="carton"
        eyebrow="Services"
        title={cat.name}
        intro={cat.description ?? <Missing what={`a short introduction to ${cat.name}`} />}
      >
        <Breadcrumbs
          items={[
            { href: "/", label: "Home" },
            { href: "/services", label: "Services" },
            { href: `/services/${cat.slug}`, label: cat.name },
          ]}
        />
      </PageHero>
      <Container className="py-16 md:py-24">
        {products.length > 0 ? (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 3} />
            ))}
          </div>
        ) : (
          <div className="max-w-xl space-y-6">
            <p className="text-sm">
              <Missing what={`products for ${cat.name}`} />
            </p>
            <p className="text-lg text-graphite">
              Tell us what you need and we will reply with a quotation.
            </p>
            <LinkButton href={`/quote?type=${cat.slug}`} size="lg">
              Request a quote
            </LinkButton>
          </div>
        )}
      </Container>
      <QuoteCta
        whatsappMessage={`Hello Offset Impression, I would like a quotation for ${cat.name}.`}
      />
    </>
  );
}
