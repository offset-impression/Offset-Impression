import type { Metadata } from "next";
import { Suspense } from "react";
import { Container, Eyebrow } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Accent } from "@/components/site/section";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";

export const metadata: Metadata = { title: "Request received", robots: { index: false } };

export default function ThankYouPage({ searchParams }: PageProps<"/quote/thank-you">) {
  return (
    <Container className="py-20 md:py-28">
      <Suspense fallback={<div className="h-64" />}>
        <ThankYou searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function ThankYou({ searchParams }: { searchParams: PageProps<"/quote/thank-you">["searchParams"] }) {
  const [params, company] = await Promise.all([searchParams, getCompanyProfile()]);
  const ref = typeof params.ref === "string" && /^[A-Z0-9-]{4,30}$/.test(params.ref) ? params.ref : null;
  const preview = params.preview === "1";
  const wa = whatsappLink(company.whatsapp, ref && !preview ? `Hello Offset Impression, about my request ${ref}:` : "Hello Offset Impression,");

  return (
    <div className="max-w-2xl">
      {preview && (
        <Notice tone="warn" title="Preview mode: this request was NOT saved" className="mb-10">
          The database is not connected yet, so nothing was stored and nobody was notified.
        </Notice>
      )}
      <Eyebrow>Request received</Eyebrow>
      <h1 className="mt-5 text-headline font-semibold">Thank you. <Accent>We&rsquo;re on it.</Accent></h1>
      {ref && !preview && ref !== "RECEIVED" && (
        <div className="mt-8 inline-block rounded-md border border-rule bg-card px-6 py-4">
          <p className="font-mono text-xs text-graphite uppercase">Your reference</p>
          <p className="mt-1 font-mono text-2xl font-medium">{ref}</p>
        </div>
      )}
      <p className="mt-8 text-lg leading-relaxed text-graphite">
        We will review your requirements and contact you with a quotation or any questions. If you gave an email address,
        a copy of your request is on its way.
      </p>
      {params.files === "partial" && (
        <Notice tone="warn" className="mt-6">Some files did not upload. Please send them to us on WhatsApp with your reference.</Notice>
      )}
      <div className="mt-10 flex flex-wrap gap-3">
        <WhatsAppButton href={wa} label="Message us on WhatsApp" />
        <LinkButton href="/products" variant="ghost">Back to products</LinkButton>
      </div>
      <p className="mt-12 border-t border-rule pt-6 text-sm text-graphite">
        Want to follow your quotations and orders online? <a href="/register" className="font-medium text-copper hover:underline">Create a free account</a> with the same email.
      </p>
    </div>
  );
}
