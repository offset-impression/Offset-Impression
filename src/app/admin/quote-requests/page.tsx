import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { QR_TONE } from "@/features/admin/status";
import { requireStaff } from "@/lib/auth/session";
import { formatDateTime, humanize } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Website requests" };

const FILTERS = ["new", "contacted", "converted", "closed", "spam", "all"] as const;

export default function QuoteRequestsPage({ searchParams }: PageProps<"/admin/quote-requests">) {
  return (
    <>
      <PageTitle
        title="Website requests"
        intro="Quote requests sent from the website by visitors who do not have an account."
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
  searchParams: PageProps<"/admin/quote-requests">["searchParams"];
}) {
  await requireStaff();
  const params = await searchParams;
  const status = FILTERS.find((f) => f === params.status) ?? "new";
  const supabase = await createClient();
  let query = supabase
    .from("quote_requests")
    .select(
      "id, request_number, status, request_type, quantity, contact_name, company_name, phone, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (status !== "all") query = query.eq("status", status);
  const { data: rows } = await query;

  return (
    <>
      <nav aria-label="Filter by status" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/admin/quote-requests?status=${f}`}
            aria-current={f === status ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${f === status ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"}`}
          >
            {humanize(f)}
          </Link>
        ))}
      </nav>
      {rows?.length ? (
        <Table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>From</th>
              <th>Service</th>
              <th>Quantity</th>
              <th>Received</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    href={`/admin/quote-requests/${r.id}`}
                    className="font-mono text-copper hover:underline"
                  >
                    {r.request_number}
                  </Link>
                </td>
                <td>
                  {r.contact_name}
                  {r.company_name && (
                    <span className="block text-xs text-graphite">{r.company_name}</span>
                  )}
                </td>
                <td>{humanize(r.request_type.replace(/-/g, "_"))}</td>
                <td className="font-mono">{r.quantity.toLocaleString("en-PK")}</td>
                <td className="whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                <td>
                  <Badge tone={QR_TONE[r.status]}>{humanize(r.status)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <EmptyState>
          No {status === "all" ? "" : humanize(status).toLowerCase()} requests.
        </EmptyState>
      )}
    </>
  );
}
