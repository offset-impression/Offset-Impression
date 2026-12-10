import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/ui/container";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";
import { getCatalogue } from "@/features/catalogue/queries";
import { CONFIRMED } from "@/lib/site/facts";

export const metadata: Metadata = {
  title: "About Offset Impression",
  description: `Offset Impression is a printing and packaging business in Karachi with ${CONFIRMED.experience} of experience.`,
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  {
    title: "Clear quotations",
    text: "Every order is priced in writing before you commit. No guesswork, no surprises.",
  },
  {
    title: "One point of contact",
    text: "You deal with Offset Impression from your first enquiry to delivery.",
  },
  { title: "Proof before print", text: "You approve the artwork proof before production starts." },
  {
    title: "Progress you can follow",
    text: "Registered customers can follow each order, step by step, online.",
  },
];

export default async function AboutPage() {
  const { categories } = await getCatalogue();
  return (
    <>
      <PageHero
        art="rosette"
        eyebrow="About us"
        title={
          <>
            {CONFIRMED.experience.replace(/^\w/, (c) => c.toUpperCase())} <Accent>in print.</Accent>
          </>
        }
        intro={`Offset Impression is an established printing and packaging business based in ${CONFIRMED.city}, ${CONFIRMED.countryName}.`}
      />

      <Section>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <PhotoPlaceholder label="Owner / team or premises photo" ratio="4/3" />
          </div>
          <div className="space-y-6 text-lg leading-relaxed text-ink-2 lg:col-span-6 lg:col-start-7">
            <Eyebrow>Our story</Eyebrow>
            <p>
              <Missing what="founding year and how the business started" />
            </p>
            <p>
              <Missing what="the business today: people, location, what you are known for" />
            </p>
            <p>
              <Missing what="what you want customers to know about working with you" />
            </p>
          </div>
        </div>
      </Section>

      <Section eyebrow="What we do" title="Our services" className="rule-top">
        <div className="grid gap-px overflow-hidden rounded-sm border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/services/${c.slug}`}
              className="group bg-paper p-7 hover:bg-card md:p-9"
            >
              <h3 className="text-title font-semibold group-hover:text-copper">{c.name}</h3>
              {c.description && <p className="mt-3 text-graphite">{c.description}</p>}
            </Link>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="How we work"
        title={
          <>
            What you can <Accent>expect from us.</Accent>
          </>
        }
        dark
      >
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
          {PRINCIPLES.map((p, i) => (
            <div key={p.title} className="border-t border-paper/15 pt-6">
              <span className="font-mono text-sm text-copper">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-title font-semibold">{p.title}</h3>
              <p className="mt-2 text-paper/65">{p.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <QuoteCta />
    </>
  );
}
