import Image from "next/image";
import type { Metadata } from "next";
import { Accent, PageHero, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { ShowcaseTile } from "@/components/site/showcase";

export const metadata: Metadata = {
  title: "Manufacturing capabilities",
  description:
    "How Offset Impression produces and checks printing and packaging orders in Karachi.",
  alternates: { canonical: "/capabilities" },
};

export default function CapabilitiesPage() {
  return (
    <>
      <PageHero
        art="flywheel"
        eyebrow="Capabilities"
        title={
          <>
            What we make, <Accent>and how.</Accent>
          </>
        }
        intro="One team manages your order from artwork proof to quality check and dispatch."
      />

      <Section
        eyebrow="Equipment & processes"
        title="Our production"
        intro="We print on our own offset press, then die-cut, crease and finish in our workshop in Karachi, so your job stays with one team from the first sheet to the finished piece."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <figure>
            <ShowcaseTile
              slug="printed-folding-cartons"
              label="Printed folding cartons"
              className="aspect-[4/3]"
            />
            <figcaption className="mt-2 text-sm text-graphite">
              Finished: printed, die-cut and folded cartons
            </figcaption>
          </figure>
          {[
            ["offset-press", "Printing: our single-colour offset press"],
            ["die-cutter", "Finishing: die-cutting and creasing"],
          ].map(([file, label]) => (
            <figure key={file}>
              <div className="overflow-hidden rounded-sm">
                <Image
                  src={`/machines/${file}.jpg`}
                  alt={`${label}, in our workshop`}
                  width={450}
                  height={800}
                  sizes="(min-width: 640px) 33vw, 100vw"
                  className="aspect-[4/3] w-full zoom-settle object-cover"
                />
              </div>
              <figcaption className="mt-2 text-sm text-graphite">{label}</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section className="rule-top">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-title font-semibold">Quality</h2>
            <p className="mt-3 text-graphite">
              Every order passes a quality check before it is marked ready for dispatch.
            </p>
          </div>
          <div>
            <h2 className="text-title font-semibold">Capacity &amp; lead times</h2>
            <p className="mt-3 text-graphite">
              Lead times depend on the product, quantity and finish, and are confirmed in your
              quotation.
            </p>
          </div>
        </div>
      </Section>

      <QuoteCta />
    </>
  );
}
