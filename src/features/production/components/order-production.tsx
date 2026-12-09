import Link from "next/link";

import { jobOptions } from "../queries";
import { JobForm } from "./forms";
import { JobStatusBadge, QcBadge } from "./view";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Order page card: job cards per item, and a form to add one where an item has none. */
export async function OrderProduction({
  supabase,
  orderId,
  orderStatus,
  items,
}: {
  supabase: Client;
  orderId: string;
  orderStatus: string;
  items: { id: string; line_no: number; description: string }[];
}) {
  const [{ data: jobs }, options] = await Promise.all([
    supabase
      .from("production_jobs")
      .select("id, job_number, order_item_id, status, quality_checks(result, seq)")
      .eq("order_id", orderId)
      .order("created_at"),
    jobOptions(supabase),
  ]);
  const open = !["dispatched", "delivered", "completed", "cancelled"].includes(orderStatus);

  return (
    <div className="space-y-5">
      {[...items]
        .sort((a, b) => a.line_no - b.line_no)
        .map((item) => {
          const itemJobs = (jobs ?? []).filter((j) => j.order_item_id === item.id);
          const active = itemJobs.some((j) => j.status !== "cancelled");
          return (
            <div
              key={item.id}
              className="border-b border-rule pb-5 last:border-0 last:pb-0"
              data-testid={`production-item-${item.line_no}`}
            >
              <p className="mb-2 text-sm font-medium">
                {item.line_no}. {item.description}
              </p>
              {itemJobs.length > 0 && (
                <ul className="mb-3 space-y-1 text-sm">
                  {itemJobs.map((j) => {
                    const last = [...j.quality_checks].sort((a, b) => b.seq - a.seq)[0];
                    return (
                      <li key={j.id} className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/production/jobs/${j.id}`}
                          className="font-mono text-copper hover:underline"
                        >
                          {j.job_number}
                        </Link>
                        <JobStatusBadge status={j.status} />
                        {last && <QcBadge result={last.result} />}
                      </li>
                    );
                  })}
                </ul>
              )}
              {!active && open && (
                <details>
                  <summary className="cursor-pointer text-sm text-copper">Add a job card</summary>
                  <div className="mt-3">
                    <JobForm
                      orderId={orderId}
                      orderItemId={item.id}
                      prefix={`new-${item.line_no}`}
                      partners={options.partners}
                      people={options.people}
                      initial={{
                        quantity: "",
                        route: "in_house",
                        partnerId: "",
                        instructions: "",
                        plannedStart: "",
                        plannedDue: "",
                        assignedTo: "",
                      }}
                    />
                  </div>
                </details>
              )}
              {!active && !open && <p className="text-sm text-graphite">No job card.</p>}
            </div>
          );
        })}
    </div>
  );
}
