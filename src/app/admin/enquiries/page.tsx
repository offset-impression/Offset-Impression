import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { Input } from "@/components/ui/field";
import { EnquiryStatusBadge } from "@/features/enquiries/components/details";
import { ENQUIRY_STATUS } from "@/features/enquiries/schemas";
import { requireStaff } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Enquiries" };

const FILTERS = [
  "open",
  "submitted",
  "under_review",
  "quoted",
  "closed",
  "cancelled",
  "all",
] as const;
const FILTER_LABEL: Record<(typeof FILTERS)[number], string> = {
  open: "Open",
  submitted: ENQUIRY_STATUS.submitted.label,
  under_review: ENQUIRY_STATUS.under_review.label,
  quoted: ENQUIRY_STATUS.quoted.label,
  closed: "Closed",
  cancelled: "Cancelled",
  all: "All",
};

export default function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  return (
    <>
      <PageTitle
        title="Enquiries"
        intro="Requests for a quotation from customers with an account."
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
  searchParams: PageProps<"/admin/enquiries">["searchParams"];
}) {
  await requireStaff();
  const params = await searchParams;
  const status = FILTERS.find((f) => f === params.status) ?? "open";
  const q = (typeof params.q === "string" ? params.q : "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 20);
  const supabase = await createClient();
  let query = supabase
    .from("enquiries")
    .select(
      "id, enquiry_number, title, status, enquiry_type, created_at, required_by, customer_accounts(display_name)",
    )
    .order("created_at", { ascending: status === "open" })
    .limit(200);
  if (status === "open") query = query.in("status", ["submitted", "under_review"]);
  else if (status !== "all") query = query.eq("status", status);
  if (q) query = query.ilike("enquiry_number", `%${q}%`);
  const { data: rows } = await query;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f}
              href={`/admin/enquiries?status=${f}`}
              aria-current={f === status ? "page" : undefined}
              className={`rounded-full border px-3 py-1 text-sm ${f === status ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"}`}
            >
              {FILTER_LABEL[f]}
            </Link>
          ))}
        </nav>
        <form role="search" className="flex gap-2">
          <input type="hidden" name="status" value="all" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="ENQ-2026-00012"
            aria-label="Find by number"
            className="h-9 w-44"
          />
          <button className="rounded-md border border-rule px-3 text-sm hover:border-ink">
            Find
          </button>
        </form>
      </div>
      {status === "open" && (
        <p className="mb-3 text-xs text-graphite">Oldest first, so nobody waits too long.</p>
      )}
      {rows?.length ? (
        <Table>
          <thead>
            <tr>
              <th>Number</th>
              <th>Customer</th>
              <th>What</th>
              <th>Received</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    href={`/admin/enquiries/${r.id}`}
                    className="font-mono text-copper hover:underline"
                  >
                    {r.enquiry_number}
                  </Link>
                </td>
                <td>{r.customer_accounts?.display_name}</td>
                <td>
                  {r.title}
                  {r.enquiry_type !== "product" && (
                    <span className="ml-1.5 text-xs text-graphite">({r.enquiry_type})</span>
                  )}
                </td>
                <td className="whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                <td>
                  <EnquiryStatusBadge status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <EmptyState>No enquiries here.</EmptyState>
      )}
    </>
  );
}
