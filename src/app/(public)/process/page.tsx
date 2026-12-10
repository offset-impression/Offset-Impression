import type { Metadata } from "next";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";

export const metadata: Metadata = {
  title: "How we work: from enquiry to delivery",
  description:
    "How ordering printing and packaging from Offset Impression works: enquiry, quotation, approval, artwork proof, production, quality check and delivery.",
  alternates: { canonical: "/process" },
};

const STEPS = [
  {
    title: "Enquiry",
    text: "Send your requirements through the quote form, WhatsApp or email. Artwork or a reference photo helps.",
  },
  {
    title: "Quotation",
    text: "We review the details, ask about anything missing, and send a written quotation.",
  },
  {
    title: "Approval & advance",
    text: "Accept the quotation. If an advance payment is needed, your quotation shows it.",
    missing: "your advance payment policy",
  },
  {
    title: "Artwork proof",
    text: "We prepare a proof. Production starts only after you approve it.",
  },
  {
    title: "Production",
    text: "Your order goes into production once the artwork proof is approved and payment is confirmed.",
  },
  {
    title: "Quality check",
    text: "Every order is checked before it is marked ready for dispatch.",
  },
  {
    title: "Dispatch & delivery",
    text: "We arrange delivery and settle the final balance.",
    missing: "delivery areas and courier arrangements",
  },
];

const FILES = [
  "PDF (preferred)",
  "AI / EPS",
  "CDR",
  "PSD",
  "SVG",
  "High-resolution PNG, JPG or TIFF",
  "ZIP for several files",
];

export default function ProcessPage() {
  return (
    <>
      <PageHero
        art="rollers"
        eyebrow="How we work"
        title={
          <>
            From enquiry <Accent>to delivery.</Accent>
          </>
        }
        intro="Seven clear steps. Registered customers can follow each one from their account."
      />
      <Section>
        <ol className="ink-line divide-y divide-rule border-y border-rule">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid reveal gap-3 py-8 md:grid-cols-12 md:py-10">
              <span className="font-mono text-sm text-copper md:col-span-1">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="text-title font-semibold md:col-span-4">{s.title}</h2>
              <div className="text-lg text-graphite md:col-span-7">
                <p>{s.text}</p>
                {s.missing && (
                  <p className="mt-2 text-sm">
                    <Missing what={s.missing} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section
        eyebrow="Artwork"
        title="Sending artwork"
        className="rule-top"
        intro="Vector files give the sharpest result. If you don't have artwork yet, send a sketch or reference photo and tell us."
      >
        <ul className="flex flex-wrap gap-2">
          {FILES.map((f) => (
            <li key={f} className="rounded-full border border-rule bg-card px-4 py-2 text-sm">
              {f}
            </li>
          ))}
        </ul>
      </Section>
      <QuoteCta />
    </>
  );
}
