import type { Metadata } from "next";

import { Container, Eyebrow } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

/** Shown by the service worker when a page cannot load without a connection. */
export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Container className="flex h-20 items-center">
        <Logo />
      </Container>
      <Container className="flex flex-1 flex-col justify-center py-16">
        <Eyebrow>No connection</Eyebrow>
        <h1 className="mt-4 text-headline font-semibold">
          You are <span className="font-serif font-normal text-copper italic">offline.</span>
        </h1>
        <p className="mt-4 max-w-md text-graphite">
          This page needs an internet connection. Please check your mobile data or Wi-Fi and try
          again. Nothing you sent before going offline has been lost.
        </p>
        {/* A full page load on purpose: it retries the network instead of the offline copy. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/"
          className="mt-8 self-start rounded-full border border-ink/80 px-5 py-2.5 text-ink hover:bg-ink hover:text-paper"
        >
          Try again
        </a>
      </Container>
    </div>
  );
}
