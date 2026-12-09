import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { Container } from "@/components/ui/container";
import { SignOutButton } from "./sign-out-button";

/** Minimal frame for the portal and dashboard until their full navigation is built. */
export function AreaShell({ label, home, children }: { label: string; home: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-rule bg-card">
        <Container className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo href={home} />
            <span className="hidden font-mono text-[0.7rem] tracking-[0.14em] text-graphite uppercase sm:inline">{label}</span>
          </div>
          <SignOutButton />
        </Container>
      </header>
      <main className="flex-1 py-12">
        <Container>{children}</Container>
      </main>
    </div>
  );
}

export function LoadingBlock() {
  return <div className="h-40 animate-pulse rounded-md bg-paper-2" aria-label="Loading" />;
}
