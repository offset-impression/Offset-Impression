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
    title: "Built for bulk orders",
    text: "International courier costs the same whether the box is half full or full, so bulk orders give you the best value per piece. One written quotation shows the printing and the courier charge separately.",
  },
];

const PRESS = [
  ["die-cutting", "Our die-cutting press shapes every box and tag"],
  ["paper-cutting", "Paper and board cut to size before printing"],
  ["stripping", "Waste stripped by hand after die-cutting"],
  ["finished-cartons", "Finished cartons counted and packed"],
] as const;

const STEPS = [
  [
    "Send your artwork",
    "Use the quote form or WhatsApp. Send the product, size, quantity, artwork (AI, PDF, PSD, PNG and more) and your delivery country.",
  ],
  [
    "Get a written quotation",
    "Printing in writing, with the courier charge to your country shown separately. Want to feel the material first? Order a paid sample.",
  ],
  [
    "Approve the proof",
    "You approve a digital proof before anything is printed, so text, colours and codes are checked first.",
  ],
  [
    "Pay and we ship",
    "Pay by international bank transfer. We produce (usually about 1 week for a bulk order), pack for export and send it by international courier.",
  ],
];

const TIMELINE = [
  {
    big: "~1 week",
    title: "Production",
    text: "For most bulk orders, after you approve the proof. Bigger or more complex jobs can take longer; your quotation gives the date.",
  },
  {
    big: "2–4 days",
    title: "Courier",
    text: "Usually 2 to 4 working days door to door by international courier once it leaves Karachi, depending on your country and customs.",
  },
  {
    big: "You choose",
    title: "Shipping paid by the buyer",
    text: "The courier charge is shown separately in your quotation, so you see the real cost before you pay. Import duties and taxes in your country are the buyer's.",
  },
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
    a: "We send by international courier to the USA, Canada, the UK, Europe, the Gulf, Australia and most other countries. Put your delivery country in the quote request and the courier charge is shown in the quotation.",
  },
  {
    q: "How do I pay from abroad?",
    a: "By international bank transfer. Payment details come with your written quotation. Samples are paid in full first, and bulk orders need an advance before production starts.",
  },
  {
    q: "Can I get a sample first?",
    a: "Yes. You always approve a free digital proof before printing. Printed samples are paid, plus the courier charge to your country, and we quote both before you decide.",
  },
  {
    q: "How long does it take?",
    a: "Usually about 1 week of production for a bulk order after you approve the proof, then 2 to 4 working days by international courier. It depends on the order and your country; your quotation gives the exact timeline.",
  },
  {
    q: "Who pays for shipping?",
    a: "The buyer. We send by international courier and show the courier charge separately in the quotation. Import duties and taxes in your country are also the buyer's.",
  },
  {
    q: "Is there a minimum order?",
    a: "We focus on bulk orders for international buyers, because courier charges make very small orders expensive per piece. Tell us your quantity and we'll tell you honestly if it makes sense.",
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
    q: "What does it cost?",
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

      <Section
        eyebrow="Inside our press"
        title={
          <>
            Real machines. <Accent>Real people.</Accent>
          </>
        }
        intro="Photos from our own printing press in Nazimabad, Karachi. No stock photos."
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {PRESS.map(([file, caption]) => (
            <figure key={file}>
              <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-paper-2">
                <Image
                  src={`/press/${file}.webp`}
                  alt={caption}
                  fill
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-3 text-sm text-graphite">{caption}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-8 text-graphite">
          Watch the press at work on Instagram:{" "}
          <a
            href="https://www.instagram.com/offset.impression/"
            className="font-medium text-copper underline-offset-4 hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            @offset.impression
          </a>
        </p>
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
        eyebrow="Timeline and shipping"
        title={
          <>
            Approve the proof. <Accent>Get it in about two weeks.</Accent>
          </>
        }
        intro="A typical bulk order: about a week on our press, then a few days with the courier. Every order is different, so your quotation always gives the real dates."
      >
        <div className="grid gap-10 md:grid-cols-3">
          {TIMELINE.map((t) => (
            <div key={t.title} className="border-t border-rule pt-6">
              <p className="font-display text-headline font-semibold text-copper">{t.big}</p>
              <h3 className="mt-3 text-lg font-semibold">{t.title}</h3>
              <p className="mt-2 text-graphite">{t.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 rounded-sm border border-rule bg-paper-2 p-6 md:p-8">
          <h3 className="text-lg font-semibold">Want to see and feel it first?</h3>
          <p className="mt-2 max-w-2xl text-graphite">
            Order a printed sample of your label, tag or box. Samples are paid, and the courier
            charge to your country is added; we quote both before you decide. Every order also gets
            a free digital proof before printing.
          </p>
          <div className="mt-5">
            <WhatsAppButton
              href={whatsappLink(
                company.whatsapp,
                "Hello Offset Impression, I'm outside Pakistan and would like a printed sample.",
              )}
              label="Ask for a sample"
            />
          </div>
        </div>
      </Section>

      <Section
        eyebrow="Where we ship"
        title={
          <>
            From Karachi <Accent>to your door.</Accent>
          </>
        }
        intro="By international courier, door to door. The courier charge is paid by the buyer and shown separately in your quotation."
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
