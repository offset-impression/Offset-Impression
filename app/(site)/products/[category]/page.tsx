import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { ProductCard } from "@/components/site/product-card";
import { PageHero } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PlaceholderBanner } from "@/components/site/missing";
import { getCatalogue, getCategory } from "@/lib/catalogue/data";

export async function generateStaticParams() {
  const { categories } = await getCatalogue();
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[category]">): Promise<Metadata> {
  const { category } = await params;
  const data = await getCategory(category);
  if (!data) return {};
  return {
    title: data.category.seoTitle ?? data.category.name,
    description: data.category.seoDescription ?? data.category.summary ?? undefined,
    alternates: { canonical: `/products/${category}` },
  };
}

export default async function CategoryPage({ params }: PageProps<"/products/[category]">) {
  const { category } = await params;
  const data = await getCategory(category);
  if (!data) notFound();
  const { category: cat, products } = data;

  return (
    <>
      {data.isPlaceholder && <PlaceholderBanner>Preview: product details and photos are placeholders.</PlaceholderBanner>}
      <PageHero eyebrow="Products" title={cat.name} intro={cat.description ?? cat.summary}>
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/products", label: "Products" }, { href: `/products/${cat.slug}`, label: cat.name }]} />
      </PageHero>
      <Container className="py-16 md:py-24">
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p, i) => <ProductCard key={p.slug} product={p} priority={i < 3} />)}
        </div>
      </Container>
      <QuoteCta whatsappMessage={`Hello Offset Impression, I would like a quotation for ${cat.name.toLowerCase()}.`} />
    </>
  );
}
