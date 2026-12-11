"use client";

import { Button } from "@/components/ui/button";
import { Container, Eyebrow } from "@/components/ui/container";
import { PageArt } from "@/components/site/page-art";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Container className="relative flex min-h-[60dvh] flex-col justify-center py-16">
      <PageArt
        kind="register"
        className="mb-6 h-36 w-44 md:absolute md:top-1/2 md:right-8 md:mb-0 md:h-56 md:w-72 md:-translate-y-1/2"
      />
      <Eyebrow>Something went wrong</Eyebrow>
      <h1 className="mt-4 animate-rise text-title font-semibold">We could not load this page.</h1>
      <p className="mt-3 max-w-md text-graphite">
        Please try again. If it keeps happening, contact us on WhatsApp.
      </p>
      <Button variant="secondary" className="mt-6 self-start" onClick={reset}>
        Try again
      </Button>
    </Container>
  );
}
