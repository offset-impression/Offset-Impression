import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { WhatsAppFloat } from "@/components/site/whatsapp";
import { PointerEffects } from "@/components/site/pointer-effects";
import { WhatsAppClickTracker } from "@/components/site/whatsapp-click-tracker";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";
import { CONFIRMED } from "@/lib/site/facts";
import { publicEnv } from "@/lib/env/public";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const company = await getCompanyProfile();

  // Structured data: only facts we actually have.
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.businessName,
    url: publicEnv.NEXT_PUBLIC_SITE_URL,
    address: {
      "@type": "PostalAddress",
      addressLocality: company.city,
      addressCountry: company.countryCode,
      ...(company.address ? { streetAddress: company.address } : {}),
    },
    ...(company.phone ? { telephone: company.phone } : {}),
    ...(company.email ? { email: company.email } : {}),
    areaServed: [CONFIRMED.countryName, "Worldwide"],
    sameAs: [CONFIRMED.instagram.url, CONFIRMED.tiktok.url, CONFIRMED.facebook.url],
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <div aria-hidden className="scroll-ink" />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <PointerEffects />
      <WhatsAppClickTracker />
      <WhatsAppFloat
        href={whatsappLink(company.whatsapp, "Hello Offset Impression, I have a question.")}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
