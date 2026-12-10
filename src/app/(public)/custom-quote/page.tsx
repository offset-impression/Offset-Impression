import type { Metadata } from "next";

import { Accent, PageHero, Section } from "@/components/site/section";
import { LinkButton } from "@/components/ui/button";
import { FILE_RULES_TEXT } from "@/features/enquiries/schemas";

export const metadata: Metadata = {
  title: "Custom printing and packaging requests",
  description:
    "Need something that is not in our catalogue? Describe it and Offset Impression, Karachi, will reply with a quotation.",
  alternates: { canonical: "/custom-quote" },
};

const STEPS = [
  [
    "Describe it",
    "What it is, the quantity, sizes, materials and finishing you have in mind. Rough is fine.",
  ],
  ["Add files", `Artwork, a photo of a sample, or a sketch. ${FILE_RULES_TEXT}`],
  [
    "Get a quotation",
    "We review it, ask about anything missing, and send a quotation you can accept or decline.",
  ],
];

export default function CustomQuotePage() {
  return (
    <>
      <PageHero
        art="dieline"
        eyebrow="Custom requests"
        title={
          <>
            Not in the catalogue? <Accent>Ask anyway.</Accent>
          </>
        }
        intro="Many jobs are one-offs or mix several products. Describe what you need and we will tell you what is possible and what it costs. Pricing is by quotation only."
      >
        <div className="flex flex-wrap gap-3">
          <LinkButton href="/account/enquiries/new?type=custom" size="lg">
            Send a custom request
          </LinkButton>
          <LinkButton href="/quote" size="lg" variant="secondary">
            Ask without an account
          </LinkButton>
        </div>
      </PageHero>
      <Section eyebrow="How it works" title="Three steps">
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="rounded-sm border border-rule bg-card p-7">
              <p className="font-mono text-sm text-copper">0{i + 1}</p>
              <h3 className="mt-2 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-graphite">{text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-2xl text-sm text-graphite">
          With an account you can follow your request, add files later, and accept the quotation
          online. Without an account, our team contacts you using the details you give.
        </p>
      </Section>
    </>
  );
}
