import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading, PageTitle } from "@/components/app/shell";
import { CartView } from "@/features/cart/components/cart-view";
import { requireAccount } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage({ searchParams }: PageProps<"/account/cart">) {
  return (
    <>
      <PageTitle
        title="Your cart"
        intro="Everything you want priced. Send it and we reply with a quotation for each item."
      />
      <Suspense fallback={<Loading />}>
        <Cart searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Cart({
  searchParams,
}: {
  searchParams: PageProps<"/account/cart">["searchParams"];
}) {
  const [viewer, params] = await Promise.all([requireAccount("/account/cart"), searchParams]);
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("addresses")
    .select("id, label, recipient_name, city, is_default")
    .eq("account_id", viewer.account.id)
    .order("is_default", { ascending: false });
  const addresses = (rows ?? []).map((a) => ({
    id: a.id,
    label: [a.label || a.recipient_name, a.city].filter(Boolean).join(", "),
  }));
  return (
    <CartView accountId={viewer.account.id} addresses={addresses} added={params.added === "1"} />
  );
}
