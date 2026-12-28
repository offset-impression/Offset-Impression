import type { Metadata } from "next";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/button";
import { PressHero } from "@/components/site/press/press-hero";
import { MachineReel } from "@/components/site/machine-reel";
import { DieCutStory } from "@/components/site/press/diecut-story";
import { ProductCard } from "@/components/site/product-card";
import { Accent, Section } from "@/components/site/section";
import { QuoteCta } from "@/components/site/cta";
import { Marquee } from "@/components/site/marquee";
import { ClientsStrip } from "@/components/site/clients";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { ShowcaseTile } from "@/components/site/showcase";
import { getCatalogue } from "@/features/catalogue/queries";
import { EXPORT_AUDIENCES } from "@/features/marketing/audiences";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";
import { CONFIRMED } from "@/lib/site/facts";
import { MACHINES } from "@/lib/site/machines";

export const metadata: Metadata = {
  title: { absolute: "Offset Impression | Printing & Packaging Company in Karachi" },
  description:
    "Packaging, commercial print, panaflex, medical and pharmaceutical cartons, garment labels and sticker labels from Offset Impression, Karachi, shipped across Pakistan and worldwide. Request a quotation.",
  alternates: { canonical: "/" },
};

const STEPS = [
  {
    title: "Tell us what you need",
    text: "Product, size, quantity and artwork, or just an idea. The quote form takes two minutes.",
  },
  {
    title: "Receive a clear quotation",
    text: "We review the details and send a written quotation. Prices are only ever confirmed in writing.",
  },
  {
    title: "Approve and confirm",
    text: "Accept the quotation, approve the artwork proof and confirm your order.",
  },
  {
    title: "Production and delivery",
    text: "Follow progress from your account until your order is ready for delivery.",
  },
];

export default async function HomePage() {
  const [catalogue, company] = await Promise.all([getCatalogue(), getCompanyProfile()]);
  const featured = catalogue.products.filter((p) => !p.isSample).slice(0, 4);
  const wa = whatsappLink(
    company.whatsapp,
    "Hello Offset Impression, I would like to ask about a printing/packaging order.",
  );

  return (
    <>
      {/* Hero: 3D press that prints a sheet as you scroll */}
      <PressHero>
        <Container className="flex h-full flex-col pt-8 pb-4 md:pt-16 md:pb-8 lg:justify-center lg:pt-0">
          <div className="max-w-xl min-w-0 lg:max-w-[42%]">
            <Eyebrow>Printing &amp; packaging · {CONFIRMED.city} · Ships worldwide</Eyebrow>
            <h1 className="mt-5 animate-rise text-display font-semibold">
              Printing <br className="hidden sm:block" />
              &amp; packaging <Accent className="sheen">from Karachi to the world.</Accent>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-graphite md:mt-7 md:text-xl">
              Offset Impression has worked in printing and packaging for {CONFIRMED.experience}.
              Packaging, cartons, labels and print for brands in Pakistan and abroad, quoted to your
              exact requirements and managed by one team.
            </p>
            <div className="mt-7 flex flex-wrap gap-3 md:mt-10">
              <LinkButton href="/quote" size="lg">
                Request a quote
              </LinkButton>
              <WhatsAppButton href={wa} size="lg" />
            </div>
          </div>
        </Container>
      </PressHero>
      <section className="border-b border-rule">
        <Container>
          <dl className="grid grid-cols-1 border-t border-rule sm:grid-cols-3">
            {[
              [
                "Experience",
                `${CONFIRMED.experience.replace(/^\w/, (c) => c.toUpperCase())} in the trade`,
              ],
              ["Based in", `${CONFIRMED.city}, ${CONFIRMED.countryName}`],
              ["Ships to", "Pakistan & worldwide"],
            ].map(([k, v]) => (
              <div
                key={k}
                className="border-rule py-6 sm:border-l sm:px-6 sm:first:border-l-0 sm:first:pl-0"
              >
                <dt className="font-mono text-[0.7rem] tracking-[0.14em] text-graphite uppercase">
                  {k}
                </dt>
                <dd className="mt-1.5 font-display text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section aria-label="For brands outside Pakistan" className="border-b border-rule stage">
        <Container className="grid gap-8 py-12 md:grid-cols-12 md:py-16">
          <div className="md:col-span-4">
            <Eyebrow className="text-paper/50">Worldwide</Eyebrow>
            <h2 className="mt-4 text-title font-semibold">
              Made in Karachi. <Accent>Shipped to your door.</Accent>
            </h2>
            <p className="mt-3 text-paper/65">
              Labels, tags and boxes for brands in the USA, the UK, Europe and the Gulf.
            </p>
            <Link
              href="/export"
              className="mt-5 inline-block font-medium text-copper underline-offset-4 hover:underline"
            >
              How ordering from abroad works →
            </Link>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-sm bg-paper/15 sm:grid-cols-2 md:col-span-8">
            {EXPORT_AUDIENCES.map((a) => (
              <li key={a.slug}>
                <Link
                  href={`/for/${a.slug}`}
                  data-spot=""
                  className="group flex h-full items-center justify-between gap-4 bg-ink p-5 transition-colors hover:bg-ink-2"
                >
                  <span className="font-display text-lg font-semibold group-hover:text-copper">
                    {a.name.replace(/ \(worldwide\)$/, "")}
                  </span>
                  <span
                    aria-hidden
                    className="text-copper transition-transform group-hover:translate-x-1"
                  >
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-label="Now booking" className="border-b border-rule bg-paper-2/60">
        <Container className="grid gap-4 py-6 sm:grid-cols-2">
          {[
            ["/for/calendars-diaries", "Now booking", "2027 calendars, diaries & greeting cards"],
            ["/for/ramzan-eid-gift-boxes", "Book early", "Ramzan & Eid gift and mithai boxes"],
          ].map(([href, tag, label]) => (
            <Link
              key={href}
              href={href}
              data-spot=""
              className="group flex items-center justify-between gap-4 rounded-sm border border-rule bg-paper p-5 hover:border-copper"
            >
              <span>
                <span className="block font-mono text-[0.7rem] tracking-[0.14em] text-copper uppercase">
                  {tag}
                </span>
                <span className="mt-1 block font-display text-lg font-semibold group-hover:text-copper">
                  {label}
                </span>
              </span>
              <span
                aria-hidden
                className="text-copper transition-transform group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
          ))}
        </Container>
      </section>

      <Marquee items={catalogue.categories.map((c) => c.name)} />

      <ClientsStrip />

      {/* What we make */}
      <Section
        eyebrow="What we do"
        title={
          <>
            Six services, <Accent>one team.</Accent>
          </>
        }
        intro="From packaging and cartons to labels, stickers, print and panaflex. You deal with us from enquiry to delivery."
      >
        <div className="grid gap-px overflow-hidden rounded-sm border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-3">
          {catalogue.categories.map((cat, i) => {
            const items = catalogue.products.filter((p) => p.categorySlug === cat.slug);
            return (
              <Link
                key={cat.slug}
                href={`/services/${cat.slug}`}
                data-spot
                className="group halftone flex flex-col bg-paper p-7 transition-colors hover:bg-card md:p-9"
              >
                <span className="font-mono text-xs text-graphite">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-10 text-title font-semibold group-hover:text-copper">
                  {cat.name}
                </h3>
                {cat.description && <p className="mt-3 text-graphite">{cat.description}</p>}
                <ul className="mt-6 flex-1 space-y-1.5 text-sm text-ink-2">
                  {items.slice(0, 4).map((p) => (
                    <li key={p.slug}>— {p.name}</li>
                  ))}
                </ul>
                <span className="mt-8 text-sm font-medium text-copper">View {cat.name} →</span>
              </Link>
            );
          })}
        </div>
      </Section>

      <DieCutStory />

      <section aria-labelledby="box-studio" className="border-b border-rule">
        <Container className="flex flex-col gap-6 py-14 md:flex-row md:items-end md:justify-between md:py-20">
          <div className="max-w-2xl">
            <Eyebrow>3D box studio</Eyebrow>
            <h2 id="box-studio" className="mt-4 text-headline font-semibold">
              Now design <Accent>your own box.</Accent>
            </h2>
            <p className="mt-4 text-lg text-graphite">
              Pick the size, colour and finish, add your logo and turn it around in 3D.
            </p>
          </div>
          <LinkButton href="/box-studio" size="lg" className="self-start md:self-auto">
            Open the box studio
          </LinkButton>
        </Container>
      </section>

      <MachineReel machines={MACHINES} />

      {/* Featured products */}
      {featured.length > 0 && (
        <Section eyebrow="Featured" title="Popular products" className="bg-paper-2/60">
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 2} />
            ))}
          </div>
          <div className="mt-12">
            <LinkButton href="/services" variant="secondary">
              See all services
            </LinkButton>
          </div>
        </Section>
      )}

      {/* Company introduction */}
      <Section>
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <Eyebrow>About us</Eyebrow>
            <p className="mt-5 text-headline font-semibold">
              {CONFIRMED.experience.replace(/^\w/, (c) => c.toUpperCase())} of printing{" "}
              <Accent>&amp; packaging.</Accent>
            </p>
          </div>
          <div className="space-y-5 text-lg leading-relaxed text-graphite md:col-span-5 md:col-start-8">
            <p>
              Offset Impression is an established printing and packaging business in{" "}
              {CONFIRMED.city}, working with brands and manufacturers that need their products to
              look right.
            </p>
            <p>
              From our workshop in Nazimabad we print on our own offset press, then die-cut, crease
              and finish in-house. One team looks after your job from the first proof to the
              finished piece, so what you approve is what you receive.
            </p>
            <Link
              href="/about"
              className="inline-block font-medium text-copper underline-offset-4 hover:underline"
            >
              More about us →
            </Link>
          </div>
        </div>
      </Section>

      {/* Process */}
      <Section eyebrow="How it works" title="From enquiry to delivery" dark>
        <ol className="grid gap-px overflow-hidden rounded-sm bg-paper/15 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="reveal-step bg-ink p-7 md:p-8"
              style={{ "--i": i } as React.CSSProperties}
            >
              <span className="font-mono text-sm text-copper">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-8 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-paper/60">{s.text}</p>
            </li>
          ))}
        </ol>
        <Link
          href="/process"
          className="mt-10 inline-block font-medium text-copper underline-offset-4 hover:underline"
        >
          How we work, in detail →
        </Link>
      </Section>

      {/* Selected work */}
      <Section
        eyebrow="What we make"
        title="From cartons to signboards"
        intro="A few of the things we print and finish every week. Choose one to see the options and request a quotation."
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
          <ShowcaseTile
            slug="printed-folding-cartons"
            label="Printed folding cartons"
            className="aspect-square md:row-span-2 md:aspect-auto md:h-full"
          />
          <ShowcaseTile slug="hang-tags" label="Hang tags" className="aspect-square" />
          <ShowcaseTile
            slug="medicine-cartons"
            label="Medicine cartons"
            className="aspect-square"
          />
          <ShowcaseTile
            slug="custom-die-cut-stickers"
            label="Custom stickers"
            className="aspect-square"
          />
          <ShowcaseTile slug="shop-signboards" label="Shop signboards" className="aspect-square" />
        </div>
      </Section>

      <QuoteCta />
    </>
  );
}
