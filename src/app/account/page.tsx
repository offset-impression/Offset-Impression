import Link from "next/link";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { LinkButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { requireAccount } from "@/lib/auth/session";

export default function AccountHome({ searchParams }: PageProps<"/account">) {
  return (
    <Suspense fallback={<Loading />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const [viewer, params] = await Promise.all([requireAccount(), searchParams]);
  const firstName = viewer.fullName.split(" ")[0] || "there";
  return (
    <>
      <PageTitle
        title={`Hello, ${firstName}`}
        intro={`You are working in ${viewer.account.displayName}.`}
      />
      {params.welcome === "1" && (
        <Notice tone="ok" className="mb-6" title="Your account is ready.">
          Add a delivery address, then request your first quotation.
        </Notice>
      )}
      {params.password === "updated" && (
        <Notice tone="ok" className="mb-6">
          Your password has been changed.
        </Notice>
      )}
      <div className="grid stagger gap-5 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Need something printed?</h2>
          <p className="mt-2 text-sm text-graphite">
            Tell us what you need and we will send you a quotation.
          </p>
          <LinkButton href="/account/enquiries/new" size="sm" className="mt-4">
            Start an enquiry
          </LinkButton>
        </Card>
        <Card>
          <h2 className="font-semibold">Delivery addresses</h2>
          <p className="mt-2 text-sm text-graphite">
            Save the addresses we deliver to, so you can pick one when you order.
          </p>
          <Link
            href="/account/addresses"
            className="mt-4 inline-block text-sm text-copper hover:underline"
          >
            Manage addresses →
          </Link>
        </Card>
      </div>
    </>
  );
}
