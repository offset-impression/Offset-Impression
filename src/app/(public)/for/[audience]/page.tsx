import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { QuoteCta } from "@/components/site/cta";
import { ClientsStrip } from "@/components/site/clients";
import { ProductCard } from "@/components/site/product-card";
import { Accent, PageHero, Section } from "@/components/site/section";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { LinkButton } from "@/components/ui/button";
import { getCatalogue } from "@/features/catalogue/queries";
import { AUDIENCES, getAudience } from "@/features/marketing/audiences";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";
import { CONFIRMED } from "@/lib/site/facts";

const LOCAL_STEPS = [
  [
    "Tell us what you need",
    "Send the product, size, quantity and your logo or artwork, online or on WhatsApp.",
  ],
  ["Get your quotation", "We reply with a clear price. You decide, with no obligation."],
  [
    "Approve and we print",
    "Approve the proof, pay by JazzCash or bank transfer, and we start production.",
  ],
];

const EXPORT_STEPS = [
  [
    "Send your artwork",
    "Use the quote form or WhatsApp: product, size, quantity, artwork and the delivery country.",
  ],
  [
    "Get a written quotation",
    "Printing, packing and shipping to your door, in one quotation. You decide, with no obligation.",
  ],
  [
    "Approve, pay, we ship",
    "Approve the digital proof, pay by international bank transfer, and we produce and ship your order.",
  ],
];

export function generateStaticParams() {
  return AUDIENCES.map((a) => ({ audience: a.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/for/[audience]">): Promise<Metadata> {
  const { audience } = await params;
  const a = getAudience(audience);
  if (!a) return {};
  return {
    title:
      a.market === "export"
        ? `${a.name}: made in ${CONFIRMED.city}, ${CONFIRMED.countryName}, shipped worldwide`
        : `${a.name}: printing & packaging in ${CONFIRMED.city}`,
    description: a.description,
    alternates: { canonical: `/for/${a.slug}` },
  };
}

export default async function AudiencePage({ params }: PageProps<"/for/[audience]">) {
  const { audience } = await params;
  const a = getAudience(audience);
  if (!a) notFound();

  const [catalogue, company] = await Promise.all([getCatalogue(), getCompanyProfile()]);
  const products = a.products.flatMap((slug) => {
    const p = catalogue.products.find((x) => x.slug === slug);
    return p ? [p] : [];
  });
  const wa = whatsappLink(company.whatsapp, a.whatsappMessage);
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: a.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <PageHero
        art="carton"
        eyebrow={a.eyebrow}
        title={
          <>
            {a.title} <Accent>{a.accent}</Accent>
          </>
        }
        intro={a.intro}
      >
        <div className="flex flex-wrap gap-3">
          <LinkButton href={`/quote?type=${a.quoteType}`} size="lg">
            Get a free quote
          </LinkButton>
          <WhatsAppButton href={wa} size="lg" />
        </div>
        <div className="mt-8">
          <Breadcrumbs
            items={[
              { href: "/", label: "Home" },
              a.market === "export"
                ? { href: "/export", label: "Worldwide" }
                : { href: "/industries", label: "Industries" },
              { href: `/for/${a.slug}`, label: a.name },
            ]}
          />
        </div>
      </PageHero>

      <Section eyebrow="Why it matters" title={<>Packaging and print that work for you.</>}>
        <div className="grid gap-10 md:grid-cols-3">
          {a.points.map((p, i) => (
            <div key={p.title} className="border-t border-rule pt-6">
              <p className="font-mono text-xs text-copper">0{i + 1}</p>
              <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
              <p className="mt-2 text-graphite">{p.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {products.length > 0 && (
        <Section
          eyebrow="What we print for you"
          title={<>Pick a product to start.</>}
          intro="Open a product to see the options, then ask for a quote. Every job is priced for your size, material and quantity."
        >
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </Section>
      )}

      <Section eyebrow="How it works" title={<>Three steps to your order.</>}>
        <ol className="grid gap-10 md:grid-cols-3">
          {(a.market === "export" ? EXPORT_STEPS : LOCAL_STEPS).map(([title, text], i) => (
            <li key={title} className="border-t border-rule pt-6">
              <p className="font-mono text-xs text-copper">Step {i + 1}</p>
              <h3 className="mt-3 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-graphite">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section eyebrow="Questions" title={<>Good to know.</>}>
        <dl className="max-w-3xl divide-y divide-rule border-y border-rule">
          {a.faqs.map((f) => (
            <div key={f.q} className="py-6">
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-2 text-graphite">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <ClientsStrip />
      <QuoteCta whatsappMessage={a.whatsappMessage} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
