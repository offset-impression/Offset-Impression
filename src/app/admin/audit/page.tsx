import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Audit log" };

/** Tables the database records changes for, with friendly names and where each record lives. */
const TABLES: Record<string, { label: string; href?: (id: string) => string }> = {
  orders: { label: "Order", href: (id) => `/admin/orders/${id}` },
  order_items: { label: "Order item" },
  payments: { label: "Payment" },
  quotations: { label: "Quotation", href: (id) => `/admin/quotes/${id}` },
  quotation_items: { label: "Quotation line" },
  quotation_item_costs: { label: "Internal cost" },
  enquiries: { label: "Enquiry", href: (id) => `/admin/enquiries/${id}` },
  production_jobs: { label: "Job card", href: (id) => `/admin/production/jobs/${id}` },
  shipments: { label: "Shipment" },
  production_partners: { label: "Partner" },
  products: { label: "Product" },
  customer_accounts: { label: "Customer account", href: (id) => `/admin/customers/${id}` },
  customer_members: { label: "Account member" },
  staff_members: { label: "Staff member" },
  payment_settings: { label: "Bank details" },
};

const IGNORED = new Set(["updated_at", "created_at"]);
const PAGE = 100;

function changedFields(oldData: unknown, newData: unknown) {
  const a = (oldData ?? {}) as Record<string, unknown>;
  const b = (newData ?? {}) as Record<string, unknown>;
  return Object.keys(b)
    .filter((k) => !IGNORED.has(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k]))
    .map((k) => k.replace(/_/g, " "));
}

export default function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  return (
    <>
      <PageTitle
        title="Audit log"
        intro="Every change to orders, payments, quotations, prices, customers and staff, with who made it. Entries cannot be edited or deleted."
      />
      <Suspense fallback={<Loading />}>
        <Log searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Log({ searchParams }: { searchParams: PageProps<"/admin/audit">["searchParams"] }) {
  await requireAdmin();
  const params = await searchParams;
  const table = typeof params.table === "string" && params.table in TABLES ? params.table : "";
  const before =
    typeof params.before === "string" && /^\d+$/.test(params.before) ? params.before : "";
  const supabase = await createClient();
  let query = supabase
    .from("audit_log")
    .select("id, table_name, record_pk, action, actor_id, old_data, new_data, created_at")
    .order("id", { ascending: false })
    .limit(PAGE);
  if (table) query = query.eq("table_name", table);
  if (before) query = query.lt("id", Number(before));
  const { data: rows } = await query;

  const actorIds = [...new Set((rows ?? []).map((r) => r.actor_id).filter(Boolean))] as string[];
  const { data: people } = actorIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", actorIds)
    : { data: [] };
  const name = new Map((people ?? []).map((p) => [p.id, p.full_name || p.email]));
  const qs = (extra: Record<string, string>) =>
    "?" + new URLSearchParams({ ...(table ? { table } : {}), ...extra }).toString();

  return (
    <>
      <form className="mb-5 flex flex-wrap items-end gap-3" action="/admin/audit">
        <div>
          <label htmlFor="audit-table" className="mb-1 block text-sm font-medium">
            Show
          </label>
          <select
            id="audit-table"
            name="table"
            defaultValue={table}
            className="h-10 rounded-md border border-rule bg-card px-3 text-sm"
          >
            <option value="">Everything</option>
            {Object.entries(TABLES).map(([k, t]) => (
              <option key={k} value={k}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="h-10 rounded-full border border-ink/80 px-4 text-sm hover:bg-ink hover:text-paper"
        >
          Filter
        </button>
      </form>
      {rows?.length ? (
        <Table>
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>What</th>
              <th>Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const t = TABLES[r.table_name];
              const changes = r.action === "UPDATE" ? changedFields(r.old_data, r.new_data) : [];
              const href = t?.href && r.action !== "DELETE" ? t.href(r.record_pk) : null;
              return (
                <tr key={r.id} data-testid="audit-row">
                  <td className="whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                  <td>{r.actor_id ? (name.get(r.actor_id) ?? "Staff or customer") : "System"}</td>
                  <td>
                    {href ? (
                      <Link href={href} className="text-copper hover:underline">
                        {t?.label ?? r.table_name}
                      </Link>
                    ) : (
                      (t?.label ?? r.table_name)
                    )}
                    <span className="block font-mono text-xs text-graphite">
                      {r.record_pk.slice(0, 8)}
                    </span>
                  </td>
                  <td>
                    <Badge
                      tone={
                        r.action === "INSERT" ? "ok" : r.action === "DELETE" ? "danger" : "info"
                      }
                    >
                      {r.action === "INSERT"
                        ? "Created"
                        : r.action === "DELETE"
                          ? "Deleted"
                          : "Changed"}
                    </Badge>
                    {changes.length > 0 && (
                      <span className="mt-1 block text-xs text-graphite">{changes.join(", ")}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      ) : (
        <EmptyState>No entries.</EmptyState>
      )}
      {rows && rows.length === PAGE && (
        <p className="mt-4 text-sm">
          <Link
            href={`/admin/audit${qs({ before: String(rows[rows.length - 1].id) })}`}
            className="text-copper hover:underline"
          >
            Older entries →
          </Link>
        </p>
      )}
    </>
  );
}
