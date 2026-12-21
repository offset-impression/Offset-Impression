import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { QuoteCta } from "@/components/site/cta";
import { Accent, PageHero, Section } from "@/components/site/section";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { LinkButton } from "@/components/ui/button";
import { EXPORT_AUDIENCES } from "@/features/marketing/audiences";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";
import { CONFIRMED } from "@/lib/site/facts";

export const metadata: Metadata = {
  title: "Labels, hang tags and boxes made in Pakistan, shipped worldwide",
  description:
    "Woven labels, hang tags, perfume boxes, cosmetics and medicine cartons printed by Offset Impression in Karachi, Pakistan, for brands in the USA, UK, Europe and the Gulf.",
  alternates: { canonical: "/export" },
};

const WHY = [
  {
    title: "Made where the world's clothes are made",
    text: "Karachi is one of the big garment and packaging cities of the world. Labels, tags and boxes are made here every day for brands abroad.",
  },
  {
    title: "Our own press, not a broker",
    text: `We print on our own offset press in Nazimabad, ${CONFIRMED.city}, then die-cut and finish in-house. We have worked in printing and packaging for ${CONFIRMED.experience}.`,
  },
  {
    title: "One quotation, door to door",
    text: "Printing, export packing and shipping to your address in one written quotation, so you know the full cost before you decide.",
  },
];

const STEPS = [
  [
    "Send your artwork",
    "Use the quote form or WhatsApp. Send the product, size, quantity, artwork (AI, PDF, PSD, PNG and more) and your delivery country.",
  ],
  [
    "Get a written quotation",
    "Printing, packing and shipping, in writing. Ask for a physical sample if you want to feel the material first.",
  ],
  [
    "Approve the proof",
    "You approve a digital proof before anything is printed, so text, colours and codes are checked first.",
  ],
  [
    "Pay and we ship",
    "Pay by international bank transfer. We produce, pack for export and ship to you, your warehouse or your factory.",
  ],
];

const SHIP_TO = [
  "United States",
  "Canada",
  "United Kingdom",
  "Ireland",
  "Europe",
  "UAE",
  "Saudi Arabia",
  "Qatar",
  "Oman",
  "Kuwait",
  "Bahrain",
  "Australia",
];

const FAQS = [
  {
    q: "Do you ship to my country?",
    a: "We ship to the USA, Canada, the UK, Europe, the Gulf, Australia and most other countries. Put your delivery country in the quote request and shipping is included in the quotation.",
  },
  {
    q: "How do I pay from abroad?",
    a: "By international bank transfer to our business account in Pakistan.",
  },
  {
    q: "Can I get a sample first?",
    a: "Yes. You always approve a digital proof, and you can ask for a physical sample in your request. The quotation says what it includes.",
  },
  {
    q: "My products are made in Pakistan. Can you deliver to my factory?",
    a: "Yes. We can deliver labels, tags and boxes straight to your manufacturer in Pakistan, so they are ready for your production.",
  },
  {
    q: "When can I reach you?",
    a: "We work Monday to Saturday, 9 am to 6 pm Pakistan time (GMT+5). That covers the whole working day in the Gulf and the morning in the UK and Europe. Messages from the USA are read first thing in our morning.",
  },
  {
    q: "What does it cost and what is the minimum order?",
    a: "Every job is quoted for its size, material, finish and quantity. Send the details and we reply with a written quotation.",
  },
];

export default async function ExportPage() {
  const company = await getCompanyProfile();
  const wa = whatsappLink(
    company.whatsapp,
    "Hello Offset Impression, I'm outside Pakistan and would like a quote.",
  );
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <PageHero
        art="rosette"
        eyebrow={`Worldwide · Made in ${CONFIRMED.countryName}`}
        title={
          <>
            Made in Karachi. <Accent>Shipped worldwide.</Accent>
          </>
        }
        intro="Woven labels, hang tags, perfume boxes and product cartons for brands in the USA, the UK, Europe and the Gulf, printed on our own press in Karachi, Pakistan."
      >
        <div className="flex flex-wrap gap-3">
          <LinkButton href="/quote" size="lg">
            Get a free quote
          </LinkButton>
          <WhatsAppButton href={wa} size="lg" />
        </div>
        <div className="mt-8">
          <Breadcrumbs
            items={[
              { href: "/", label: "Home" },
              { href: "/export", label: "Worldwide" },
            ]}
          />
        </div>
      </PageHero>

      <Section
        eyebrow="What we make for brands abroad"
        title={
          <>
            Four things we do <Accent>best.</Accent>
          </>
        }
        intro="Choose yours to see the products, how ordering works and the answers to common questions."
      >
        <div className="grid gap-x-8 gap-y-14 md:grid-cols-2">
          {EXPORT_AUDIENCES.map((a) => (
            <Link key={a.slug} href={`/for/${a.slug}`} className="group" data-spot="">
              <div className="relative aspect-[16/9] overflow-hidden rounded-sm bg-paper-2">
                <Image
                  src={`/products/${a.image ?? a.products[0]}.webp`}
                  alt={`${a.name}: example of what we print`}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <h2 className="mt-6 text-title font-semibold group-hover:text-copper">{a.name}</h2>
              <p className="mt-2 max-w-md text-graphite">{a.intro}</p>
              <span className="mt-4 inline-block text-sm font-medium text-copper">
                See {a.name.replace(/ \(worldwide\)$/, "").toLowerCase()} →
              </span>
            </Link>
          ))}
        </div>
      </Section>

      <Section eyebrow="Why order from us" title={<>Pakistan-made, done properly.</>}>
        <div className="grid gap-10 md:grid-cols-3">
          {WHY.map((p, i) => (
            <div key={p.title} className="border-t border-rule pt-6">
              <p className="font-mono text-xs text-copper">0{i + 1}</p>
              <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
              <p className="mt-2 text-graphite">{p.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow="Ordering from abroad" title="Four steps, all online" dark>
        <ol className="grid gap-px overflow-hidden rounded-sm bg-paper/15 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li
              key={title}
              className="reveal-step bg-ink p-7 md:p-8"
              style={{ "--i": i } as React.CSSProperties}
            >
              <span className="font-mono text-sm text-copper">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-8 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-paper/60">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        eyebrow="Where we ship"
        title={
          <>
            From Karachi <Accent>to your door.</Accent>
          </>
        }
        intro="By courier for samples and smaller orders, or by air or sea freight for bulk. Shipping is quoted with your order."
      >
        <ul className="flex flex-wrap gap-3">
          {SHIP_TO.map((c) => (
            <li
              key={c}
              className="rounded-full border border-rule bg-paper px-4 py-2 text-sm font-medium"
            >
              {c}
            </li>
          ))}
          <li className="rounded-full border border-dashed border-rule px-4 py-2 text-sm text-graphite">
            and most other countries
          </li>
        </ul>
      </Section>

      <Section eyebrow="Questions" title={<>Good to know.</>}>
        <dl className="max-w-3xl divide-y divide-rule border-y border-rule">
          {FAQS.map((f) => (
            <div key={f.q} className="py-6">
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-2 text-graphite">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <QuoteCta
        title={
          <>
            Send your artwork. <Accent>We&rsquo;ll quote it, shipped.</Accent>
          </>
        }
        text="Product, size, quantity, artwork and your delivery country. We reply with a written quotation, and you decide."
        whatsappMessage="Hello Offset Impression, I'm outside Pakistan and would like a quote."
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
