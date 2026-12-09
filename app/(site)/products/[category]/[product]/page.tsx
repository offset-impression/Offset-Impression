import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Container, Eyebrow } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";
import { ProductCard } from "@/components/site/product-card";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { Missing, PlaceholderBanner } from "@/components/site/missing";
import { QuoteCta } from "@/components/site/cta";
import { getCatalogue, getProduct } from "@/lib/catalogue/data";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";
import type { Product } from "@/lib/catalogue/types";

export async function generateStaticParams() {
  const { products } = await getCatalogue();
  return products.map((p) => ({ category: p.categorySlug, product: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[category]/[product]">): Promise<Metadata> {
  const { category, product } = await params;
  const data = await getProduct(category, product);
  if (!data) return {};
  const p = data.product;
  return {
    title: p.seoTitle ?? `${p.name} in Karachi`,
    description: p.seoDescription ?? `${p.summary ?? p.name} Request a quotation from Offset Impression, Karachi.`,
    alternates: { canonical: `/products/${category}/${product}` },
    openGraph: p.images[0] ? { images: [{ url: p.images[0].url, alt: p.images[0].alt }] } : undefined,
  };
}

function formatPrice(price: NonNullable<Product["price"]>) {
  const amount = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 4 }).format(price.amount);
  return `${price.currency} ${amount}${price.unit ? ` ${price.unit}` : ""}`;
}

export default async function ProductPage({ params }: PageProps<"/products/[category]/[product]">) {
  const { category, product: slug } = await params;
  const [data, company] = await Promise.all([getProduct(category, slug), getCompanyProfile()]);
  if (!data) notFound();
  const { product: p, related, isPlaceholder } = data;

  const specs: { label: string; value: React.ReactNode }[] = [
    { label: "Materials", value: p.materials.length ? p.materials.join(", ") : null },
    { label: "Sizes", value: p.dimensions },
    { label: "Printing", value: p.printingOptions.length ? p.printingOptions.join(", ") : null },
    { label: "Finishing", value: p.finishingOptions.length ? p.finishingOptions.join(", ") : null },
    { label: "Customisation", value: p.customization },
    { label: "Minimum order", value: p.minQuantity ? `${p.minQuantity.toLocaleString("en-PK")} ${p.minQuantityUnit ?? "pieces"}` : null },
    { label: "Price", value: p.price ? `${formatPrice(p.price)} (approved price; final total in your quotation)` : null },
  ].filter((s) => s.value);

  const quoteHref = `/quote?type=${p.enquiryType}&product=${p.slug}`;
  const wa = whatsappLink(company.whatsapp, `Hello Offset Impression, I'm interested in ${p.name}. Could you send me a quotation?`);

  return (
    <>
      {isPlaceholder && <PlaceholderBanner>Preview: this product page uses placeholder content.</PlaceholderBanner>}
      <Container className="pt-10 pb-16 md:pt-14 md:pb-24">
        <Breadcrumbs items={[
          { href: "/", label: "Home" },
          { href: "/products", label: "Products" },
          { href: `/products/${p.categorySlug}`, label: p.categoryName },
          { href: `/products/${p.categorySlug}/${p.slug}`, label: p.name },
        ]} />

        <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Gallery */}
          <div className="lg:col-span-7">
            {p.images.length > 0 ? (
              <div className="grid gap-3">
                <Image src={p.images[0].url} alt={p.images[0].alt} width={1400} height={1050} priority
                  className="aspect-[4/3] w-full rounded-sm object-cover" sizes="(min-width: 1024px) 58vw, 100vw" />
                {p.images.length > 1 && (
                  <div className="grid grid-cols-3 gap-3">
                    {p.images.slice(1, 4).map((img) => (
                      <Image key={img.url} src={img.url} alt={img.alt} width={600} height={450}
                        className="aspect-[4/3] w-full rounded-sm object-cover" sizes="20vw" />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid gap-3">
                <PhotoPlaceholder label={`${p.name} — main photo`} ratio="4/3" />
                <div className="grid grid-cols-3 gap-3">
                  <PhotoPlaceholder label="Detail" ratio="1/1" />
                  <PhotoPlaceholder label="In use" ratio="1/1" />
                  <PhotoPlaceholder label="Finish" ratio="1/1" />
                </div>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="lg:col-span-5">
            <Eyebrow>{p.categoryName}</Eyebrow>
            <h1 className="mt-4 text-headline font-semibold">{p.name}</h1>
            {p.summary && <p className="mt-5 text-lg leading-relaxed text-graphite">{p.summary}</p>}

            <div className="mt-6">
              {p.sourcing === "in_house" && <Badge tone="ok">Produced in-house</Badge>}
              {p.sourcing === "partner" && <Badge tone="info">Arranged through our production partners</Badge>}
              {p.sourcing === null && <Missing what="in-house or partner" />}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href={quoteHref} size="lg">Request a quote</LinkButton>
              <WhatsAppButton href={wa} size="lg" label="Ask on WhatsApp" />
            </div>

            <dl className="mt-10 divide-y divide-rule border-y border-rule">
              {specs.map((s) => (
                <div key={s.label} className="grid grid-cols-3 gap-4 py-4 text-sm">
                  <dt className="font-medium">{s.label}</dt>
                  <dd className="col-span-2 text-graphite">{s.value}</dd>
                </div>
              ))}
              {specs.length === 0 && (
                <div className="py-4 text-sm">
                  <Missing what="materials, sizes, printing and finishing options" />
                </div>
              )}
            </dl>
            {!p.price && (
              <p className="mt-4 text-sm text-graphite">Pricing depends on size, material, quantity and finish. We confirm it in a written quotation.</p>
            )}
          </div>
        </div>

        {p.description && (
          <div className="mt-20 grid gap-8 border-t border-rule pt-12 lg:grid-cols-12">
            <h2 className="text-title font-semibold lg:col-span-4">About this product</h2>
            <div className="space-y-4 text-lg leading-relaxed whitespace-pre-line text-ink-2 lg:col-span-7">{p.description}</div>
          </div>
        )}
      </Container>

      {related.length > 0 && (
        <section className="border-t border-rule bg-paper-2/60 py-16 md:py-24">
          <Container>
            <h2 className="mb-10 text-title font-semibold">More in {p.categoryName.toLowerCase()}</h2>
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => <ProductCard key={r.slug} product={r} />)}
            </div>
          </Container>
        </section>
      )}
      <QuoteCta whatsappMessage={`Hello Offset Impression, I'm interested in ${p.name}.`} />
    </>
  );
}
