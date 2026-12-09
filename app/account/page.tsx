import { Suspense } from "react";
import { requireCustomer } from "@/lib/auth/session";
import { LoadingBlock } from "@/components/app/area-shell";
import { Notice } from "@/components/ui/notice";

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <AccountOverview searchParams={searchParams} />
    </Suspense>
  );
}

async function AccountOverview({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const user = await requireCustomer();
  const params = await searchParams;
  return (
    <div className="max-w-2xl space-y-6">
      {params.password === "updated" && <Notice tone="ok">Your password has been updated.</Notice>}
      <h1 className="text-headline font-semibold">Hello{user.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}.</h1>
      {user.customerId ? (
        <p className="text-graphite">Your account is active. Quotations, orders, invoices and files will appear here.</p>
      ) : (
        <Notice tone="warn" title="Account not yet linked">
          Please confirm your email address using the link we sent you.
        </Notice>
      )}
      <Notice tone="info" title="Under construction (Phase 4)">
        The full customer portal (Overview, My Orders, Quotations, Invoices &amp; Payments, My Files, Profile) is built in Phase 4.
      </Notice>
    </div>
  );
}
