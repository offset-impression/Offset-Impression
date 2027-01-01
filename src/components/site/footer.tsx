import Link from "next/link";
import { cacheLife } from "next/cache";
import { Container } from "@/components/ui/container";
import { LogoMark } from "@/components/ui/logo-mark";
import { getCatalogue } from "@/features/catalogue/queries";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";
import { CONFIRMED } from "@/lib/site/facts";
import { FOOTER_COMPANY, FOOTER_HELP } from "./nav";
import { Missing } from "./missing";

async function Year() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export async function SiteFooter() {
  const [company, catalogue] = await Promise.all([getCompanyProfile(), getCatalogue()]);
  const wa = whatsappLink(company.whatsapp);

  return (
    <footer className="relative overflow-hidden stage">
      {/* Our mark, very large and faint, turning as the footer scrolls into view. */}
      <LogoMark className="footer-mark pointer-events-none absolute -right-24 -bottom-40 h-[34rem] w-auto opacity-[0.07] md:-right-16 md:h-[44rem]" />
      <Container className="relative py-16 md:py-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="flex items-center gap-3">
              <LogoMark motion="breathe" className="h-12 w-auto" />
              <p className="font-display text-[1.35rem] font-semibold tracking-tight">
                Offset <span className="font-serif font-normal text-copper italic">Impression</span>
              </p>
            </div>
            <p className="mt-4 max-w-xs text-paper/60">
              Printing and packaging in {CONFIRMED.city} for {CONFIRMED.experience}. Shipping across
              Pakistan and worldwide.
            </p>
            <dl className="mt-8 space-y-3 text-sm">
              <div>
                <dt className="sr-only">Address</dt>
                <dd className="text-paper/80">
                  {company.address ?? <Missing what="address" tone="dark" />}
                </dd>
              </div>
              <div>
                <dt className="sr-only">Phone</dt>
                <dd>
                  {company.phone ? (
                    <a
                      href={`tel:${company.phone.replace(/\s/g, "")}`}
                      className="hover:text-copper"
                    >
                      {company.phone}
                    </a>
                  ) : (
                    <Missing what="phone" tone="dark" />
                  )}
                </dd>
              </div>
              <div>
                <dt className="sr-only">WhatsApp</dt>
                <dd>
                  {wa ? (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-copper"
                    >
                      WhatsApp {company.whatsapp}
                    </a>
                  ) : (
                    <Missing what="WhatsApp number" tone="dark" />
                  )}
                </dd>
              </div>
              <div>
                <dt className="sr-only">Email</dt>
                <dd>
                  {company.email ? (
                    <a href={`mailto:${company.email}`} className="hover:text-copper">
                      {company.email}
                    </a>
                  ) : (
                    <Missing what="email" tone="dark" />
                  )}
                </dd>
              </div>
              {company.businessHours && (
                <div>
                  <dt className="sr-only">Hours</dt>
                  <dd className="text-paper/80">{company.businessHours}</dd>
                </div>
              )}
              <div>
                <dt className="sr-only">Instagram</dt>
                <dd>
                  <a
                    href={CONFIRMED.instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-copper"
                  >
                    Instagram {CONFIRMED.instagram.handle}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="sr-only">TikTok</dt>
                <dd>
                  <a
                    href={CONFIRMED.tiktok.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-copper"
                  >
                    TikTok {CONFIRMED.tiktok.handle}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="sr-only">Facebook</dt>
                <dd>
                  <a
                    href={CONFIRMED.facebook.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-copper"
                  >
                    Facebook
                  </a>
                </dd>
              </div>
            </dl>
          </div>
          <FooterColumn
            title="Services"
            className="md:col-span-3 md:col-start-6"
            links={[
              ...catalogue.categories.map((c) => ({ href: `/services/${c.slug}`, label: c.name })),
              { href: "/services", label: "All services" },
            ]}
          />
          <FooterColumn title="Company" className="md:col-span-2" links={FOOTER_COMPANY} />
          <FooterColumn title="Help" className="md:col-span-2" links={FOOTER_HELP} />
        </div>
        <div className="mt-16 flex flex-col gap-2 border-t border-paper/15 pt-6 text-xs text-paper/45 sm:flex-row sm:justify-between">
          <p>
            © <Year /> {CONFIRMED.businessName}. {CONFIRMED.city}, {CONFIRMED.countryName}.
          </p>
          <p>Prices are confirmed in your quotation.</p>
        </div>
      </Container>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
  className,
}: {
  title: string;
  links: readonly { href: string; label: string }[];
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="font-mono text-[0.7rem] tracking-[0.14em] text-paper/45 uppercase">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-paper/80 transition-colors hover:text-copper">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
