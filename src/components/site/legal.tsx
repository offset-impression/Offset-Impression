import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { Notice } from "@/components/ui/notice";

/** Long-form legal page layout with a clear "draft" warning. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <Container className="py-16 md:py-24">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-headline font-semibold">{title}</h1>
        <p className="mt-3 font-mono text-xs text-graphite">Last updated: {updated}</p>
        <Notice tone="warn" title="Draft for review" className="mt-8">
          This text is a starting draft. It must be reviewed by Offset Impression (and ideally a
          legal adviser) before the website goes live. Items marked &ldquo;To be added&rdquo; need
          your information.
        </Notice>
        <div className="mt-10 space-y-5 leading-relaxed text-ink-2 [&_h2]:mt-12 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
        </div>
      </div>
    </Container>
  );
}
