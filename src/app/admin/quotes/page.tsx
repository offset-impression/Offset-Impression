import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { Notice } from "@/components/ui/notice";
import { QuoteStatusBadge } from "@/features/quotations/components/view";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Quotations" };

const FILTERS = ["open", "draft", "issued", "accepted", "declined", "closed", "all"] as const;
const FILTER_LABEL: Record<(typeof FILTERS)[number], string> = {
  open: "Drafts and sent",
  draft: "Drafts",
  issued: "Sent",
  accepted: "Accepted",
  declined: "Declined",
  closed: "Replaced or withdrawn",
  all: "All",
};

export default function QuotesPage({ searchParams }: PageProps<"/admin/quotes">) {
  return (
    <>
      <PageTitle
        title="Quotations"
        intro="Create quotations from an enquiry, or from a customer's page."
      />
      <Suspense fallback={<Loading />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({
  searchParams,
}: {
  searchParams: PageProps<"/admin/quotes">["searchParams"];
}) {
  await requireAdmin();
  const params = await searchParams;
  const status = FILTERS.find((f) => f === params.status) ?? "open";
  const supabase = await createClient();
  let query = supabase
    .from("quotations")
    .select(
      "id, quotation_number, revision, status, valid_until, total, currency, created_at, customer_accounts(display_name)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (status === "open") query = query.in("status", ["draft", "issued"]);
  else if (status === "closed") query = query.in("status", ["superseded", "withdrawn", "expired"]);
  else if (status !== "all") query = query.eq("status", status);
  const { data: rows } = await query;

  return (
    <>
      {params.deleted === "1" && (
        <Notice tone="ok" className="mb-5">
          Draft deleted.
        </Notice>
      )}
      <nav aria-label="Filter by status" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/admin/quotes?status=${f}`}
            aria-current={f === status ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${f === status ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"}`}
          >
            {FILTER_LABEL[f]}
          </Link>
        ))}
      </nav>
      {rows?.length ? (
        <Table>
          <thead>
            <tr>
              <th>Number</th>
              <th>Customer</th>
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
                    href={`/admin/quotes/${r.id}`}
                    className="font-mono text-copper hover:underline"
                  >
                    {r.quotation_number}
                    {r.revision > 1 && ` rev ${r.revision}`}
                  </Link>
                </td>
                <td>{r.customer_accounts?.display_name}</td>
                <td className="whitespace-nowrap">{formatAmount(r.total, r.currency)}</td>
                <td className="whitespace-nowrap">{formatDate(r.valid_until)}</td>
                <td>
                  <QuoteStatusBadge quote={r} staff />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <EmptyState>No quotations here.</EmptyState>
      )}
    </>
  );
}
