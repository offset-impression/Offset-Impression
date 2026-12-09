"use client";

import { Button } from "@/components/ui/button";
import { Container, Eyebrow } from "@/components/ui/container";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Container className="flex min-h-[60dvh] flex-col justify-center py-16">
      <Eyebrow>Something went wrong</Eyebrow>
      <h1 className="mt-4 text-title font-semibold">We could not load this page.</h1>
      <p className="mt-3 max-w-md text-graphite">
        Please try again. If it keeps happening, contact us on WhatsApp.
      </p>
      <Button variant="secondary" className="mt-6 self-start" onClick={reset}>
        Try again
      </Button>
    </Container>
  );
}
