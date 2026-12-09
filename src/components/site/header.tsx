import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { LinkButton } from "@/components/ui/button";
import { MAIN_NAV } from "./nav";
import { MobileMenu } from "./mobile-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-rule/70 bg-paper/85 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-6 md:h-[72px]">
        <Logo />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-full px-3.5 py-2 text-[0.95rem] text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/account"
            className="rounded-full px-3.5 py-2 text-[0.95rem] text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
          >
            Sign in
          </Link>
          <LinkButton href="/quote" size="sm">
            Request a quote
          </LinkButton>
        </div>
        <MobileMenu />
      </Container>
    </header>
  );
}
