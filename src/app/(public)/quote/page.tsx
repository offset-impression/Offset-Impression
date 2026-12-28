import type { Metadata } from "next";
import { Suspense } from "react";

import { Accent } from "@/components/site/section";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { Container, Eyebrow } from "@/components/ui/container";
import { getCatalogue } from "@/features/catalogue/queries";
import { QuoteForm } from "@/features/quote-requests/components/quote-form";
import { OTHER_TYPE } from "@/features/quote-requests/schemas";
import { publicEnv } from "@/lib/env/public";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";

export const metadata: Metadata = {
  title: "Request a quote",
  description:
    "Request a quotation for packaging, printing, panaflex, cartons, garment labels or stickers from Offset Impression, Karachi.",
  alternates: { canonical: "/quote" },
};

export default async function QuotePage({ searchParams }: PageProps<"/quote">) {
  const company = await getCompanyProfile();
  return (
    <div className="paper-grain">
      <Container className="pt-14 pb-20 md:pt-20 md:pb-28">
        <div className="mb-12 grid gap-6 md:mb-16 md:grid-cols-12">
          <div className="md:col-span-8">
            <Eyebrow>Request a quote</Eyebrow>
            <h1 className="mt-5 text-headline font-semibold">
              Tell us what you need. <Accent>Two minutes.</Accent>
            </h1>
          </div>
          <div className="self-end text-graphite md:col-span-4">
            <p>Prefer to talk? Send us a message.</p>
            <WhatsAppButton
              href={whatsappLink(
                company.whatsapp,
                "Hello Offset Impression, I would like a quotation.",
              )}
              size="sm"
              className="mt-3"
            />
          </div>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-paper-2" />}>
          <QuoteFormLoader searchParams={searchParams} />
        </Suspense>
      </Container>
    </div>
  );
}

async function QuoteFormLoader({
  searchParams,
}: {
  searchParams: PageProps<"/quote">["searchParams"];
}) {
  const [params, catalogue] = await Promise.all([searchParams, getCatalogue()]);
  const options = [
    ...catalogue.categories.map((c) => ({ value: c.slug, label: c.name })),
    { value: OTHER_TYPE, label: "Something else" },
  ];
  const slug = typeof params.product === "string" ? params.product : null;
  const product = slug ? catalogue.products.find((p) => p.slug === slug) : undefined;
  const notes = typeof params.notes === "string" ? params.notes.slice(0, 600) : "";
  const rawType = typeof params.type === "string" ? params.type : product?.categorySlug;
  const initialType = options.some((o) => o.value === rawType) ? (rawType ?? null) : null;

  return (
    <QuoteForm
      options={options}
      initialType={initialType}
      product={product ? { slug: product.slug, name: product.name } : null}
      initialNotes={notes}
      turnstileSiteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null}
    />
  );
}
