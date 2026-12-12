import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { QuoteCta } from "@/components/site/cta";
import { ClientsStrip } from "@/components/site/clients";
import { Accent, PageHero, Section } from "@/components/site/section";
import { LinkButton } from "@/components/ui/button";
import { getCatalogue } from "@/features/catalogue/queries";
import { CONFIRMED } from "@/lib/site/facts";

export const metadata: Metadata = {
  title: "Our work",
  description:
    "Photos of packaging, labels, signboards and print made by Offset Impression in Karachi.",
  alternates: { canonical: "/work" },
};

/**
 * Real photos of jobs. They come from the product pictures staff upload in the admin
 * catalogue; our illustrative renders are left out so only genuine work is shown.
 */
export default async function WorkPage() {
  const { products } = await getCatalogue();
  const photos = products
    .filter((p) => !p.isSample)
    .flatMap((p) =>
      p.images
        .filter((img) => !img.stock)
        .map((img, i) => ({
          key: `${p.slug}-${i}`,
          url: img.url,
          product: p.name,
          slug: p.slug,
          category: p.categoryName,
        })),
    );

  return (
    <>
      <PageHero
        art="pile"
        eyebrow="Our work"
        title={
          <>
            Printed and packed <Accent>in Karachi.</Accent>
          </>
        }
        intro="A look at jobs from our press: packaging, labels, signboards and print for businesses like yours."
      />
      <Section>
        {photos.length > 0 ? (
          <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">
            {photos.map((p) => (
              <li key={p.key} className="mb-6 break-inside-avoid">
                <Link href={`/products/${p.slug}`} className="group block">
                  <div className="overflow-hidden rounded-sm bg-paper-2">
                    <Image
                      src={p.url}
                      alt={`${p.product} printed by ${CONFIRMED.businessName}`}
                      width={900}
                      height={700}
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="mt-3 font-medium group-hover:text-copper">{p.product}</p>
                  <p className="text-sm text-graphite">{p.category}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="max-w-xl space-y-6">
            <p className="text-lg text-graphite">
              Photos of our latest jobs are on the way. Until then, see what we&rsquo;re printing
              this week on Instagram.
            </p>
            <div className="flex flex-wrap gap-3">
              <LinkButton href={CONFIRMED.instagram.url} size="lg" variant="secondary">
                Instagram {CONFIRMED.instagram.handle}
              </LinkButton>
              <LinkButton href="/services" size="lg" variant="ghost">
                Browse our services
              </LinkButton>
            </div>
          </div>
        )}
      </Section>
      <ClientsStrip />
      <QuoteCta />
    </>
  );
}
