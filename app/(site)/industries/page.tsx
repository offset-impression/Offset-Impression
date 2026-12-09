import type { Metadata } from "next";
import Link from "next/link";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";

export const metadata: Metadata = {
  title: "Industries we serve",
  description: "Printing and packaging for apparel brands, perfume and cosmetics, medical and pharmaceutical products, and consumer goods in Pakistan.",
  alternates: { canonical: "/industries" },
};

const INDUSTRIES = [
  { name: "Apparel & garments", text: "Labels, hang tags and clothing tags for clothing brands and garment manufacturers.", href: "/products/garment-branding" },
  { name: "Perfume & fragrance", text: "Boxes and outer packaging for perfume and fragrance products.", href: "/products/packaging" },
  { name: "Medical & pharmaceutical", text: "Cartons and packaging for medical and pharmaceutical products.", href: "/products/packaging" },
  { name: "Consumer products", text: "Custom printed product boxes for retail and e-commerce brands.", href: "/products/packaging" },
];

export default function IndustriesPage() {
  return (
    <>
      <PageHero eyebrow="Industries" title={<>Built for brands <Accent>that ship products.</Accent></>}
        intro="We work with businesses that need their products labelled, tagged and packed well." />
      <Section>
        <div className="grid gap-x-8 gap-y-16 md:grid-cols-2">
          {INDUSTRIES.map((i) => (
            <Link key={i.name} href={i.href} className="group">
              <PhotoPlaceholder label={`${i.name} — example work`} ratio="16/9" />
              <h2 className="mt-6 text-title font-semibold group-hover:text-copper">{i.name}</h2>
              <p className="mt-2 max-w-md text-graphite">{i.text}</p>
              <span className="mt-4 inline-block text-sm font-medium text-copper">See products →</span>
            </Link>
          ))}
        </div>
        <p className="mt-16 text-sm"><Missing what="confirm these industries; client names only with written permission" /></p>
      </Section>
      <QuoteCta />
    </>
  );
}
