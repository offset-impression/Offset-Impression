import type { Metadata } from "next";
import Link from "next/link";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";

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
  },
  {
    name: "Perfume & fragrance",
    text: "Boxes and outer packaging for perfume and fragrance products.",
    href: "/services/packaging-studio",
  },
  {
    name: "Medical & pharmaceutical",
    text: "Cartons for medical and pharmaceutical products.",
    href: "/services/medical-pharmaceutical-cartons",
  },
  {
    name: "Consumer products",
    text: "Printed packaging, stickers and product labels for retail and e-commerce brands.",
    href: "/services/packaging-studio",
  },
  {
    name: "Retail & advertising",
    text: "Commercial print and panaflex for shops, events and promotions.",
    href: "/services/commercial-print-studio",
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
              <PhotoPlaceholder label={`${i.name} — example work`} ratio="16/9" />
              <h2 className="mt-6 text-title font-semibold group-hover:text-copper">{i.name}</h2>
              <p className="mt-2 max-w-md text-graphite">{i.text}</p>
              <span className="mt-4 inline-block text-sm font-medium text-copper">
                See the service →
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-16 text-sm">
          <Missing what="confirm these industries; client names only with written permission" />
        </p>
      </Section>
      <QuoteCta />
    </>
  );
}
