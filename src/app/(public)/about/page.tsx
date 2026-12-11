import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/ui/container";
import Image from "next/image";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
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
            <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-paper-2">
              <Image
                src="/machines/offset-press.jpg"
                alt="Our offset press in the Offset Impression workshop, Karachi"
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="zoom-settle object-cover"
              />
            </div>
          </div>
          <div className="space-y-6 text-lg leading-relaxed text-ink-2 lg:col-span-6 lg:col-start-7">
            <Eyebrow>Our story</Eyebrow>
            <p>
              For {CONFIRMED.experience}, Offset Impression has printed packaging, labels and
              commercial print for businesses in {CONFIRMED.city} and across {CONFIRMED.countryName}
              .
            </p>
            <p>
              Today we work from our own workshop in Nazimabad, with an offset press, die-cutting
              and finishing under one roof. That lets us control colour, cut and quality ourselves,
              instead of passing your job between suppliers.
            </p>
            <p>
              Working with us is simple: tell us what you need, approve a written quotation and an
              artwork proof, and follow your order online until it is delivered. No surprises, and
              one team to talk to.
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
