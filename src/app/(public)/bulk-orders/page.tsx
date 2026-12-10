import type { Metadata } from "next";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";
import { LinkButton } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Bulk & repeat orders for manufacturers",
  description:
    "Bulk and repeat printing and packaging orders for manufacturers and brands. Request a bulk quotation from Offset Impression, Karachi.",
  alternates: { canonical: "/bulk-orders" },
};

const NEEDS = [
  ["Product and specification", "Type, size, material, printing colours and finish."],
  ["Quantities", "Per design or variant, and whether it is a one-off or a repeat run."],
  ["Artwork", "Final files, or tell us what still needs preparing."],
  ["Timing", "When you need delivery, and any staggered dispatch."],
  ["Delivery", "City and address, or several locations."],
];

export default function BulkOrdersPage() {
  return (
    <>
      <PageHero
        art="pile"
        eyebrow="Bulk orders"
        title={
          <>
            Large runs. <Accent>Repeat orders.</Accent>
          </>
        }
        intro="For manufacturers and brands ordering in volume, or re-ordering regularly. Every bulk order is quoted to your exact requirements."
      >
        <LinkButton href="/quote" size="lg">
          Request a bulk quote
        </LinkButton>
      </PageHero>
      <Section eyebrow="For a fast quotation" title="What to send us">
        <dl className="divide-y divide-rule border-y border-rule">
          {NEEDS.map(([k, v]) => (
            <div key={k} className="grid gap-2 py-6 md:grid-cols-12">
              <dt className="text-lg font-semibold md:col-span-4">{k}</dt>
              <dd className="text-graphite md:col-span-8">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section
        eyebrow="Repeat orders"
        title="Re-ordering made simple"
        className="rule-top"
        intro="With a customer account, your past orders and specifications are kept on record, so a repeat order starts from what you approved last time."
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-sm border border-rule bg-card p-7">
            <h3 className="text-lg font-semibold">Payment terms</h3>
            <p className="mt-2 text-graphite">
              Bulk orders are confirmed with an advance payment, with the balance before or on
              delivery.
            </p>
            <p className="mt-3 text-sm">
              <Missing what="standard advance % and terms for bulk / repeat customers" />
            </p>
          </div>
          <div className="rounded-sm border border-rule bg-card p-7">
            <h3 className="text-lg font-semibold">Outside Karachi</h3>
            <p className="mt-2 text-graphite">
              Ordering from another city? Tell us where, and we will include delivery in the
              quotation.
            </p>
            <p className="mt-3 text-sm">
              <Missing what="cities you deliver to" />
            </p>
          </div>
        </div>
      </Section>
      <QuoteCta
        title={
          <>
            Planning a bulk order? <Accent>Let&rsquo;s quote it.</Accent>
          </>
        }
        whatsappMessage="Hello Offset Impression, I would like a quotation for a bulk order."
      />
    </>
  );
}
