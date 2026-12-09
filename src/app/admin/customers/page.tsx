import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/field";
import { requireStaff } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <>
      <PageTitle title="Customers" intro="Customer accounts created on the website." />
      <Suspense fallback={<Loading />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({
  searchParams,
}: {
  searchParams: PageProps<"/admin/customers">["searchParams"];
}) {
  await requireStaff();
  const { q: rawQ } = await searchParams;
  const q = (typeof rawQ === "string" ? rawQ : "").trim().slice(0, 80);
  const supabase = await createClient();
  let query = supabase
    .from("customer_accounts")
    .select(
      "id, display_name, account_type, phone, billing_email, is_active, credit_terms_approved, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (q) {
    const safe = q.replace(/[%_,()\\]/g, " ");
    query = query.or(
      `display_name.ilike.%${safe}%,billing_email.ilike.%${safe}%,phone.ilike.%${safe}%`,
    );
  }
  const { data: rows } = await query;

  return (
    <>
      <form className="mb-5 flex max-w-md gap-2" role="search">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search by name, email or phone"
          aria-label="Search customers"
        />
        <button className="rounded-md border border-rule px-4 text-sm hover:border-ink">
          Search
        </button>
      </form>
      {rows?.length ? (
        <Table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Type</th>
              <th>Contact</th>
              <th>Joined</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td>
                  <Link href={`/admin/customers/${a.id}`} className="text-copper hover:underline">
                    {a.display_name}
                  </Link>
                </td>
                <td>{a.account_type === "business" ? "Business" : "Individual"}</td>
                <td className="text-sm">
                  {a.phone ?? "—"}
                  {a.billing_email && (
                    <span className="block text-xs text-graphite">{a.billing_email}</span>
                  )}
                </td>
                <td className="whitespace-nowrap">{formatDate(a.created_at)}</td>
                <td className="space-x-1">
                  <Badge tone={a.is_active ? "ok" : "neutral"}>
                    {a.is_active ? "Active" : "Disabled"}
                  </Badge>
                  {a.credit_terms_approved && <Badge tone="info">Credit terms</Badge>}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <EmptyState>
          {q ? "No customers match that search." : "No customer accounts yet."}
        </EmptyState>
      )}
    </>
  );
}
