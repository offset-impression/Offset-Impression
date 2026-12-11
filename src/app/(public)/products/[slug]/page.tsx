import Link from "next/link";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";
import { ProductCard } from "@/components/site/product-card";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Container, Eyebrow } from "@/components/ui/container";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";
import { getCatalogue, getProduct } from "@/features/catalogue/queries";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";

/** Placeholder param so the build has at least one path while the catalogue is empty. */
const NO_PRODUCTS = "no-products-yet";

export async function generateStaticParams() {
  const { products } = await getCatalogue();
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: NO_PRODUCTS }];
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProduct(slug);
  if (!data) return {};
  const p = data.product;
  return {
    title: `${p.name} in Karachi`,
    description: `${p.summary ?? p.name} Request a quotation from Offset Impression, Karachi.`,
    alternates: { canonical: `/products/${slug}` },
    robots: p.isSample ? { index: false } : undefined,
    openGraph: p.images[0]
      ? { images: [{ url: p.images[0].url, alt: p.images[0].alt }] }
      : undefined,
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const [data, company] = await Promise.all([getProduct(slug), getCompanyProfile()]);
  if (!data) notFound();
  const { product: p, related } = data;

  const quoteHref = `/quote?type=${p.categorySlug}&product=${p.slug}`;
  const wa = whatsappLink(
    company.whatsapp,
    `Hello Offset Impression, I'm interested in ${p.name}. Could you send me a quotation?`,
  );

  return (
    <>
      <Container className="pt-10 pb-16 md:pt-14 md:pb-24">
        <Breadcrumbs
          items={[
            { href: "/", label: "Home" },
            { href: "/services", label: "Services" },
            { href: `/services/${p.categorySlug}`, label: p.categoryName },
            { href: `/products/${p.slug}`, label: p.name },
          ]}
        />

        <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="min-w-0 lg:col-span-7">
            {p.images.length > 0 ? (
              <div className="grid gap-3">
                <Image
                  src={p.images[0].url}
                  alt={p.images[0].alt}
                  width={1400}
                  height={1050}
                  priority
                  className="aspect-[4/3] w-full rounded-sm object-cover"
                  sizes="(min-width: 1024px) 58vw, 100vw"
                />
                {p.images.length > 1 && (
                  <div className="grid grid-cols-3 gap-3">
                    {p.images.slice(1, 4).map((img) => (
                      <Image
                        key={img.url}
                        src={img.url}
                        alt={img.alt}
                        width={600}
                        height={450}
                        className="aspect-[4/3] w-full rounded-sm object-cover"
                        sizes="20vw"
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <PhotoPlaceholder label={`${p.name} — product photo`} ratio="4/3" />
            )}
          </div>

          <div className="min-w-0 lg:col-span-5">
            <Eyebrow>{p.categoryName}</Eyebrow>
            <h1 className="mt-4 text-headline font-semibold">{p.name}</h1>
            {p.isSample && (
              <div className="mt-4">
                <Badge tone="warn">Sample product for testing</Badge>
              </div>
            )}
            {p.summary && <p className="mt-5 text-lg leading-relaxed text-graphite">{p.summary}</p>}

            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href={quoteHref} size="lg">
                Request a quote
              </LinkButton>
              <LinkButton
                href={`/account/enquiries/new?product=${p.slug}`}
                size="lg"
                variant="secondary"
              >
                Add to cart
              </LinkButton>
              <WhatsAppButton href={wa} size="lg" label="Ask on WhatsApp" />
            </div>
            <p className="mt-4 text-sm text-graphite">
              Have an account?{" "}
              <Link
                href={`/account/enquiries/new?product=${p.slug}`}
                className="text-ink underline underline-offset-4"
              >
                Send this enquiry from your account
              </Link>{" "}
              to follow it and get your quotation online.
            </p>

            <p className="mt-8 border-t border-rule pt-6 text-sm text-graphite">
              Pricing depends on size, material, quantity and finish. We confirm it in a written
              quotation.
            </p>
            {!p.description && (
              <p className="mt-4 text-sm">
                <Missing what="product details (materials, sizes, options)" />
              </p>
            )}
          </div>
        </div>

        {p.description && (
          <div className="mt-20 grid gap-8 border-t border-rule pt-12 lg:grid-cols-12">
            <h2 className="text-title font-semibold lg:col-span-4">About this product</h2>
            <div className="space-y-4 text-lg leading-relaxed whitespace-pre-line text-ink-2 lg:col-span-7">
              {p.description}
            </div>
          </div>
        )}
      </Container>

      {related.length > 0 && (
        <section className="border-t border-rule bg-paper-2/60 py-16 md:py-24">
          <Container>
            <h2 className="mb-10 text-title font-semibold">More in {p.categoryName}</h2>
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <ProductCard key={r.slug} product={r} />
              ))}
            </div>
          </Container>
        </section>
      )}
      <QuoteCta whatsappMessage={`Hello Offset Impression, I'm interested in ${p.name}.`} />
    </>
  );
}
