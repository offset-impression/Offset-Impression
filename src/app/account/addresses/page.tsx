import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, EmptyState, Loading, PageTitle } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { deleteAddress, setDefaultAddress } from "@/features/accounts/actions";
import { AddressForm } from "@/features/accounts/components/address-form";
import { requireAccount } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Addresses" };

export default function AddressesPage() {
  return (
    <>
      <PageTitle title="Delivery addresses" intro="Where we deliver your orders." />
      <Suspense fallback={<Loading />}>
        <Addresses />
      </Suspense>
    </>
  );
}

async function Addresses() {
  const { account } = await requireAccount("/account/addresses");
  const supabase = await createClient();
  const { data: addresses } = await supabase
    .from("addresses")
    .select(
      "id, label, recipient_name, phone, line1, line2, city, region, postal_code, country, is_default",
    )
    .eq("account_id", account.id)
    .order("is_default", { ascending: false })
    .order("created_at");

  return (
    <div className="space-y-6">
      {addresses?.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id}>
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold">{a.label || a.recipient_name}</p>
                  {a.is_default && <Badge tone="accent">Default</Badge>}
                </div>
                <address className="mt-2 text-sm leading-relaxed text-graphite not-italic">
                  {a.recipient_name}
                  {a.phone && ` · ${a.phone}`}
                  <br />
                  {a.line1}
                  {a.line2 && `, ${a.line2}`}
                  <br />
                  {[a.city, a.region, a.postal_code].filter(Boolean).join(", ")}, {a.country}
                </address>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                  {!a.is_default && (
                    <form action={setDefaultAddress}>
                      <input type="hidden" name="id" value={a.id} />
                      <button className="text-copper hover:underline">Make default</button>
                    </form>
                  )}
                  <form action={deleteAddress}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="text-graphite hover:text-danger">
                      Delete<span className="sr-only"> {a.label || a.line1}</span>
                    </button>
                  </form>
                </div>
                <details className="mt-4 border-t border-rule pt-4">
                  <summary className="cursor-pointer text-sm font-medium">Edit</summary>
                  <div className="mt-4">
                    <AddressForm initial={a} />
                  </div>
                </details>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>No addresses yet. Add the first one below.</EmptyState>
      )}
      <Card>
        <h2 className="mb-5 font-semibold">Add an address</h2>
        <AddressForm key={addresses?.length ?? 0} />
      </Card>
    </div>
  );
}
