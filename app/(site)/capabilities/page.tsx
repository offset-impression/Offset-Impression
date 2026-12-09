import type { Metadata } from "next";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { Missing } from "@/components/site/missing";
import { SourcingSplit } from "@/components/site/sourcing-split";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";
import { getCatalogue } from "@/lib/catalogue/data";

export const metadata: Metadata = {
  title: "Manufacturing capabilities",
  description: "What Offset Impression produces in-house in Karachi, and what we arrange through production partners.",
  alternates: { canonical: "/capabilities" },
};

export default async function CapabilitiesPage() {
  const { products } = await getCatalogue();
  return (
    <>
      <PageHero eyebrow="Capabilities" title={<>What we make, <Accent>and how.</Accent></>}
        intro="Some products we produce ourselves; others we arrange through production partners. We always tell you which is which." />

      <Section eyebrow="Who makes your order" title="In-house and partner production">
        <SourcingSplit products={products} />
      </Section>

      <Section eyebrow="Equipment & processes" title="Our production" className="rule-top"
        intro={<Missing what="the printing, cutting and finishing processes you want to mention publicly (only real, current equipment)" />}>
        <div className="grid gap-4 sm:grid-cols-3">
          <PhotoPlaceholder label="Production area (real photo only)" ratio="4/3" />
          <PhotoPlaceholder label="Printing (real photo only)" ratio="4/3" />
          <PhotoPlaceholder label="Finishing (real photo only)" ratio="4/3" />
        </div>
      </Section>

      <Section className="rule-top">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h2 className="text-title font-semibold">Quality</h2>
              <p className="mt-3 text-graphite">Every order passes a quality check before it is marked ready for dispatch.</p>
              <p className="mt-3 text-sm"><Missing what="any certifications (only real, current ones), important for pharmaceutical packaging" /></p>
            </div>
            <div>
              <h2 className="text-title font-semibold">Capacity &amp; lead times</h2>
              <p className="mt-3 text-graphite">Lead times depend on the product, quantity and finish, and are confirmed in your quotation.</p>
              <p className="mt-3 text-sm"><Missing what="typical lead times or capacity, if you want to publish them" /></p>
            </div>
          </div>
      </Section>

      <QuoteCta />
    </>
  );
}
