import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Card, EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { JobStatusBadge, QcBadge } from "@/features/production/components/view";
import { JOB_STATUS, type JobStatus } from "@/features/production/schemas";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, todayInKarachi } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Production" };

const OPEN: JobStatus[] = ["planned", "in_progress", "on_hold", "completed"];

export default function ProductionPage() {
  return (
    <>
      <PageTitle
        title="Production"
        intro="Job cards for orders in production. A job can only start once the order's artwork is approved and payment is authorized."
      />
      <Suspense fallback={<Loading />}>
        <Board />
      </Suspense>
    </>
  );
}

async function Board() {
  await requireStaff();
  const supabase = await createClient();
  const [{ data: jobs }, { data: orders }] = await Promise.all([
    supabase
      .from("production_jobs")
      .select(
        "id, job_number, status, planned_due, route, production_partners(name), orders(id, order_number, status, customer_accounts(display_name)), order_items(line_no, description), quality_checks(result, seq)",
      )
      .in("status", OPEN)
      .order("planned_due", { ascending: true, nullsFirst: false })
      .limit(300),
    supabase
      .from("orders")
      .select(
        "id, order_number, status, estimated_dispatch_date, customer_accounts(display_name), order_items(id), production_jobs(id, order_item_id, status)",
      )
      .in("status", ["confirmed", "in_production", "quality_check"])
      .order("created_at"),
  ]);

  // Completed jobs drop off the board once the order has moved past quality check.
  const board = (jobs ?? []).filter(
    (j) =>
      j.status !== "completed" ||
      ["in_production", "quality_check"].includes(j.orders?.status ?? ""),
  );
  const needsJobs = (orders ?? []).filter((o) =>
    o.order_items.some(
      (i) => !o.production_jobs.some((j) => j.order_item_id === i.id && j.status !== "cancelled"),
    ),
  );
  const today = todayInKarachi();

  return (
    <div className="space-y-8">
      {needsJobs.length > 0 && (
        <Card>
          <h2 className="mb-3 font-semibold">Orders needing job cards</h2>
          <ul className="space-y-2 text-sm">
            {needsJobs.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/admin/orders/${o.id}#production`}
                  className="font-mono text-copper hover:underline"
                >
                  {o.order_number}
                </Link>
                <span>{o.customer_accounts?.display_name}</span>
                <span className="text-graphite">
                  · {o.status === "confirmed" ? "waiting for approval or payment" : "in production"}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {OPEN.map((status) => {
        const rows = board.filter((j) => j.status === status);
        return (
          <section key={status} aria-labelledby={`col-${status}`}>
            <h2 id={`col-${status}`} className="mb-3 flex items-center gap-2 font-semibold">
              {status === "completed"
                ? "Completed — waiting for quality check"
                : JOB_STATUS[status].label}
              <span className="font-mono text-xs text-graphite">{rows.length}</span>
            </h2>
            {rows.length ? (
              <Table>
                <thead>
                  <tr>
                    <th>Job</th>
                    <th>Order</th>
                    <th>Item</th>
                    <th>Made by</th>
                    <th>Due</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((j) => {
                    const lastQc = [...j.quality_checks].sort((a, b) => b.seq - a.seq)[0];
                    const late = j.planned_due && j.planned_due < today && status !== "completed";
                    return (
                      <tr key={j.id}>
                        <td>
                          <Link
                            href={`/admin/production/jobs/${j.id}`}
                            className="font-mono text-copper hover:underline"
                          >
                            {j.job_number}
                          </Link>
                        </td>
                        <td>
                          <span className="font-mono">{j.orders?.order_number}</span>
                          <span className="block text-xs text-graphite">
                            {j.orders?.customer_accounts?.display_name}
                          </span>
                        </td>
                        <td className="max-w-64">
                          {j.order_items?.line_no}. {j.order_items?.description}
                        </td>
                        <td>{j.route === "partner" ? j.production_partners?.name : "Our team"}</td>
                        <td className={late ? "text-danger" : undefined}>
                          {j.planned_due ? formatDate(j.planned_due) : "—"}
                          {late && " (late)"}
                        </td>
                        <td className="space-x-1">
                          <JobStatusBadge status={j.status} />
                          {lastQc && <QcBadge result={lastQc.result} />}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            ) : (
              <EmptyState>No jobs here.</EmptyState>
            )}
          </section>
        );
      })}
    </div>
  );
}
