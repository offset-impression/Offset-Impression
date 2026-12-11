import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Loading } from "@/components/app/shell";
import { PageArt } from "@/components/site/page-art";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { createAccount } from "@/features/accounts/actions";
import { AccountForm } from "@/features/accounts/components/account-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Set up your account", robots: { index: false } };

export default function OnboardingPage() {
  return (
    <div className="min-h-dvh paper-grain">
      <div aria-hidden className="scroll-ink" />
      <Container className="flex h-16 items-center">
        <Logo />
      </Container>
      <Container className="max-w-2xl py-10">
        <main id="main">
          <div className="flex items-center justify-between gap-6">
            <div>
              <h1 className="animate-rise text-title font-semibold">Set up your account</h1>
              <p className="mt-2 animate-rise text-graphite [animation-delay:80ms]">
                One more step before you can request quotations.
              </p>
            </div>
            <PageArt kind="carton" className="hidden h-28 w-36 shrink-0 sm:block" />
          </div>
          <div className="mt-8 animate-rise [animation-delay:160ms]">
            <Suspense fallback={<Loading />}>
              <Onboarding />
            </Suspense>
          </div>
        </main>
      </Container>
    </div>
  );
}

async function Onboarding() {
  const viewer = await requireUser("/onboarding");
  return (
    <>
      {viewer.accounts.length > 0 && (
        <p className="mb-6 text-sm text-graphite">
          You already have an account.{" "}
          <Link href="/account" className="text-copper underline">
            Go to your account
          </Link>{" "}
          or add a business account below.
        </p>
      )}
      <AccountForm action={createAccount} submitLabel="Create account" />
    </>
  );
}
