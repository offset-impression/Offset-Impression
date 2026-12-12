import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { QR_TONE } from "@/features/admin/status";
import { LEAD_SOURCE_LABEL, LEAD_SOURCES } from "@/features/quote-requests/schemas";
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
      <Suspense fallback={null}>
        <LeadSources />
      </Suspense>
      <Suspense fallback={<Loading />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

/** Where the last 90 days of website requests came from, as visitors told us. */
async function LeadSources() {
  await requireStaff();
  const since = daysAgo(90);
  const supabase = await createClient();
  const { data } = await supabase
    .from("quote_requests")
    .select("lead_source")
    .neq("status", "spam")
    .gte("created_at", since)
    .limit(5000);
  const rows = data ?? [];
  if (!rows.length) return null;
  const counts = new Map<string, number>();
  for (const r of rows) {
    const key = r.lead_source ?? "unknown";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const order = [...LEAD_SOURCES.map(([value]) => value), "unknown"];
  const items = order.filter((k) => counts.has(k));
  return (
    <section aria-labelledby="lead-sources" className="mb-6 rounded-md border border-rule p-4">
      <h2 id="lead-sources" className="text-sm font-medium">
        Where requests came from{" "}
        <span className="font-normal text-graphite">(last 90 days, {rows.length} requests)</span>
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        {items.map((k) => (
          <li key={k} className="rounded-full border border-rule px-3 py-1">
            {k === "unknown" ? "Not answered" : (LEAD_SOURCE_LABEL[k] ?? k)}{" "}
            <span className="font-mono text-copper">{counts.get(k)}</span>
          </li>
        ))}
      </ul>
    </section>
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
