import type { ReactNode } from "react";

import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { LogoMark } from "@/components/ui/logo-mark";
import type { ArtKind } from "@/components/site/page-art";

import { NavLinks, type NavItem } from "./nav-links";
import { SectionArt } from "./section-art";

/** Frame for the customer area and the staff dashboard. */
export function AppShell({
  label,
  home,
  nav,
  user,
  switcher,
  bell,
  children,
}: {
  label: string;
  home: string;
  nav: NavItem[];
  user: { name: string; email: string };
  switcher?: ReactNode;
  bell?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <div aria-hidden className="scroll-ink print:hidden" />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <header className="relative border-b border-rule bg-card print:hidden">
        <CmykStrip />
        <Container className="flex h-16 w-full items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Logo href={home} />
            <span className="hidden font-mono text-[0.7rem] tracking-[0.14em] text-graphite uppercase sm:inline">
              {label}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            {switcher}
            {bell}
            <span
              className="hidden max-w-48 truncate text-sm text-graphite md:inline"
              title={user.email}
            >
              {user.name || user.email}
            </span>
            <SignOutButton />
          </div>
        </Container>
      </header>
      <Container className="flex w-full flex-1 flex-col gap-6 py-6 lg:flex-row lg:gap-10 lg:py-10">
        <nav aria-label={label} className="lg:w-52 lg:shrink-0 print:hidden">
          <NavLinks items={nav} />
        </nav>
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </Container>
    </div>
  );
}

export function SignOutButton() {
  return (
    <form action="/auth/sign-out" method="post">
      <button
        type="submit"
        className="rounded-full border border-rule px-3 py-1.5 text-sm text-graphite hover:border-ink hover:text-ink"
      >
        Sign out
      </button>
    </form>
  );
}

/** The logo's colours as bars along the bottom of the header; they slide in when a page opens. */
function CmykStrip() {
  return (
    <div aria-hidden className="absolute inset-x-0 bottom-0 flex h-[3px] cmyk-strip">
      <span className="bg-brand-yellow" />
      <span className="bg-brand-red" />
      <span className="bg-brand-lilac" />
      <span className="bg-brand-plum" />
      <span className="bg-brand-blue" />
    </div>
  );
}

export function PageTitle({
  title,
  intro,
  actions,
  art,
}: {
  title: ReactNode;
  intro?: ReactNode;
  actions?: ReactNode;
  /** A small looping print motion graphic beside the heading (chosen by section if left out). */
  art?: ArtKind;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <SectionArt kind={art} className="hidden h-14 w-[4.4rem] shrink-0 sm:block print:hidden" />
        <div className="min-w-0">
          <h1 className="animate-rise text-title font-semibold">{title}</h1>
          {intro && (
            <p className="mt-2 max-w-2xl animate-rise text-graphite [animation-delay:80ms]">
              {intro}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex animate-rise flex-wrap gap-2 [animation-delay:140ms]">{actions}</div>
      )}
    </div>
  );
}

export function Loading() {
  return (
    <div
      className="ink-loading relative grid h-48 place-items-center overflow-hidden rounded-md bg-paper-2"
      role="status"
      aria-label="Loading"
    >
      <LogoMark className="logo-loading h-12 w-auto opacity-80" />
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`reveal rounded-md border border-rule bg-card p-5 transition-shadow duration-300 hover:shadow-[0_14px_34px_-26px_rgb(22_21_19/0.5)] md:p-6 ${className ?? ""}`}
    >
      {children}
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="halftone animate-rise overflow-hidden rounded-md border border-dashed border-rule px-5 py-8 text-center text-sm text-graphite">
      {children}
    </p>
  );
}

/** Simple responsive table wrapper. */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="relative reveal overflow-x-auto rounded-md border border-rule bg-card">
      <table className="w-full rows-in text-left text-sm [&_tbody_tr]:border-t [&_tbody_tr]:border-rule [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-paper-2/60 [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-2.5 [&_th]:font-mono [&_th]:text-[0.7rem] [&_th]:font-medium [&_th]:tracking-wide [&_th]:text-graphite [&_th]:uppercase">
        {children}
      </table>
    </div>
  );
}
