import { CONFIRMED } from "@/lib/site/facts";
import type { Metadata } from "next";
import { Container, Eyebrow } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/button";
import { PhotoPlaceholder } from "@/components/ui/photo-placeholder";
import { Accent, PageHero } from "@/components/site/section";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { Missing } from "@/components/site/missing";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Contact Offset Impression in Karachi by WhatsApp, phone or email, or request a quotation online.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const c = await getCompanyProfile();
  const wa = whatsappLink(c.whatsapp, "Hello Offset Impression, I have a question.");
  const rows: [string, React.ReactNode][] = [
    [
      "WhatsApp",
      wa ? (
        <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-copper">
          {c.whatsapp}
        </a>
      ) : (
        <Missing what="WhatsApp number" />
      ),
    ],
    [
      "Phone",
      c.phone ? (
        <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="hover:text-copper">
          {c.phone}
        </a>
      ) : (
        <Missing what="phone number" />
      ),
    ],
    [
      "Email",
      c.email ? (
        <a href={`mailto:${c.email}`} className="hover:text-copper">
          {c.email}
        </a>
      ) : (
        <Missing what="email address" />
      ),
    ],
    [
      "Instagram",
      <a
        key="ig"
        href={CONFIRMED.instagram.url}
        target="_blank"
        rel="noopener noreferrer"
        className="hover:text-copper"
      >
        {CONFIRMED.instagram.handle}
      </a>,
    ],
    [
      "Facebook",
      <a
        key="fb"
        href={CONFIRMED.facebook.url}
        target="_blank"
        rel="noopener noreferrer"
        className="hover:text-copper"
      >
        {CONFIRMED.facebook.label}
      </a>,
    ],
    [
      "Address",
      c.address ? (
        <span className="whitespace-pre-line">{c.address}</span>
      ) : (
        <Missing what="full address" />
      ),
    ],
    [
      "Hours",
      c.businessHours ? (
        <span className="whitespace-pre-line">{c.businessHours}</span>
      ) : (
        <Missing what="working hours" />
      ),
    ],
  ];

  return (
    <>
      <PageHero
        art="register"
        eyebrow="Contact"
        title={
          <>
            Let&rsquo;s talk <Accent>about your order.</Accent>
          </>
        }
        intro="WhatsApp is the quickest way to reach us. For a quotation, the quote form collects everything we need in one go."
      >
        <div className="flex flex-wrap gap-3">
          <WhatsAppButton href={wa} size="lg" />
          <LinkButton href="/quote" size="lg" variant="secondary">
            Request a quote
          </LinkButton>
        </div>
      </PageHero>
      <Container className="grid gap-12 py-16 md:py-24 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Eyebrow>Get in touch</Eyebrow>
          <dl className="mt-6 divide-y divide-rule border-y border-rule">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-3 gap-4 py-5">
                <dt className="font-medium">{k}</dt>
                <dd className="col-span-2 text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <PhotoPlaceholder label="Map — embed after the address is confirmed" ratio="4/3" />
        </div>
      </Container>
    </>
  );
}
