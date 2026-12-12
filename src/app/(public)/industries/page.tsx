import type { Metadata } from "next";
import Link from "next/link";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import Image from "next/image";
import { AUDIENCES } from "@/features/marketing/audiences";

export const metadata: Metadata = {
  title: "Industries we serve",
  description:
    "Printing and packaging for apparel brands, perfume, medical and pharmaceutical products, consumer goods and retail in Pakistan.",
  alternates: { canonical: "/industries" },
};

const INDUSTRIES = [
  {
    name: "Apparel & garments",
    text: "Garment labels for clothing brands and garment manufacturers.",
    href: "/services/garment-labels",
    image: "woven-labels",
  },
  {
    name: "Perfume & fragrance",
    text: "Boxes and outer packaging for perfume and fragrance products.",
    href: "/services/packaging-studio",
    image: "printed-folding-cartons",
  },
  {
    name: "Medical & pharmaceutical",
    text: "Cartons for medical and pharmaceutical products.",
    href: "/services/medical-pharmaceutical-cartons",
    image: "medicine-cartons",
  },
  {
    name: "Consumer products",
    text: "Printed packaging, stickers and product labels for retail and e-commerce brands.",
    href: "/services/sticker-product-labels",
    image: "product-labels-on-rolls",
  },
  {
    name: "Retail & advertising",
    text: "Commercial print and panaflex for shops, events and promotions.",
    href: "/services/commercial-print-studio",
    image: "shop-signboards",
  },
];

export default function IndustriesPage() {
  return (
    <>
      <PageHero
        art="fan"
        eyebrow="Industries"
        title={
          <>
            Built for brands <Accent>that ship products.</Accent>
          </>
        }
        intro="We work with businesses that need their products labelled, packed and promoted well."
      />
      <Section>
        <div className="grid gap-x-8 gap-y-16 md:grid-cols-2">
          {INDUSTRIES.map((i) => (
            <Link key={i.name} href={i.href} className="group">
              <div className="relative aspect-[16/9] overflow-hidden rounded-sm bg-paper-2">
                <Image
                  src={`/products/${i.image}.webp`}
                  alt={`${i.name}: example of what we print`}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <h2 className="mt-6 text-title font-semibold group-hover:text-copper">{i.name}</h2>
              <p className="mt-2 max-w-md text-graphite">{i.text}</p>
              <span className="mt-4 inline-block text-sm font-medium text-copper">
                See the service →
              </span>
            </Link>
          ))}
        </div>
      </Section>
      <Section
        eyebrow="Made for you"
        title={<>Who we print for.</>}
        intro="See what we make for businesses like yours, and get a quote in minutes."
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {AUDIENCES.map((a) => (
            <li key={a.slug}>
              <Link
                href={`/for/${a.slug}`}
                className="group flex h-full items-center justify-between gap-4 rounded-sm border border-rule p-6 hover:border-copper"
              >
                <span>
                  <span className="block font-semibold group-hover:text-copper">{a.name}</span>
                  <span className="mt-1 block text-sm text-graphite">{a.intro}</span>
                </span>
                <span aria-hidden className="text-copper">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <QuoteCta />
    </>
  );
}
