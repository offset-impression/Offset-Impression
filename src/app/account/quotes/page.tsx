import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { QuoteStatusBadge } from "@/features/quotations/components/view";
import { requireAccount } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Quotations" };

export default function QuotesPage() {
  return (
    <>
      <PageTitle
        title="Quotations"
        intro="Our prices for your enquiries. Accept a quotation to place the order."
      />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const viewer = await requireAccount("/account/quotes");
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("quotations")
    .select("id, quotation_number, revision, status, valid_until, total, currency, issued_at")
    .eq("account_id", viewer.account.id)
    .neq("status", "draft")
    .order("issued_at", { ascending: false })
    .limit(200);

  if (!rows?.length) {
    return (
      <EmptyState>
        No quotations yet. We send one after reviewing your{" "}
        <Link href="/account/enquiries" className="text-copper hover:underline">
          enquiries
        </Link>
        .
      </EmptyState>
    );
  }
  return (
    <Table>
      <thead>
        <tr>
          <th>Number</th>
          <th>Total</th>
          <th>Valid until</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>
              <Link
                href={`/account/quotes/${r.id}`}
                className="font-mono text-copper hover:underline"
              >
                {r.quotation_number}
                {r.revision > 1 && ` rev ${r.revision}`}
              </Link>
            </td>
            <td className="whitespace-nowrap">{formatAmount(r.total, r.currency)}</td>
            <td className="whitespace-nowrap">{formatDate(r.valid_until)}</td>
            <td>
              <QuoteStatusBadge quote={r} />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
