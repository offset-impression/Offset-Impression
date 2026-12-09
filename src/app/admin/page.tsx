import Link from "next/link";
import { Suspense } from "react";

import { Loading, PageTitle } from "@/components/app/shell";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default function AdminHome() {
  return (
    <>
      <PageTitle title="Work queues" intro="What needs attention now." />
      <Suspense fallback={<Loading />}>
        <Queues />
      </Suspense>
    </>
  );
}

type Queue = { label: string; count: number; href?: string; hint: string };

async function Queues() {
  const viewer = await requireStaff();
  const supabase = await createClient();
  const count = async (query: PromiseLike<{ count: number | null }>) => (await query).count ?? 0;
  const head = { count: "exact" as const, head: true };

  const [requests, enquiries, ordersConfirmed, inProduction, qc, ready] = await Promise.all([
    count(supabase.from("quote_requests").select("id", head).eq("status", "new")),
    count(supabase.from("enquiries").select("id", head).eq("status", "submitted")),
    count(supabase.from("orders").select("id", head).eq("status", "confirmed")),
    count(supabase.from("orders").select("id", head).eq("status", "in_production")),
    count(supabase.from("orders").select("id", head).eq("status", "quality_check")),
    count(supabase.from("orders").select("id", head).eq("status", "ready_for_dispatch")),
  ]);
  const adminQueues: Queue[] =
    viewer.staffRole === "admin"
      ? [
          {
            label: "Draft quotations",
            count: await count(
              supabase.from("quotations").select("id", head).eq("status", "draft"),
            ),
            href: "/admin/quotes?status=draft",
            hint: "Not yet sent to the customer",
          },
          {
            label: "Quotations sent",
            count: await count(
              supabase.from("quotations").select("id", head).eq("status", "issued"),
            ),
            href: "/admin/quotes?status=issued",
            hint: "Waiting for the customer's reply",
          },
          {
            label: "Payments to verify",
            count: await count(
              supabase.from("payments").select("id", head).eq("status", "pending_verification"),
            ),
            href: "/admin/payments",
            hint: "Customers reported a payment",
          },
        ]
      : [];

  const queues: Queue[] = [
    {
      label: "New website requests",
      count: requests,
      href: "/admin/quote-requests",
      hint: "Visitors waiting for a reply",
    },
    {
      label: "New enquiries",
      count: enquiries,
      href: "/admin/enquiries?status=submitted",
      hint: "From signed-in customers",
    },
    ...adminQueues,
    {
      label: "Confirmed orders",
      count: ordersConfirmed,
      href: "/admin/orders?status=confirmed",
      hint: "Waiting for artwork and payment",
    },
    {
      label: "In production",
      count: inProduction,
      href: "/admin/production",
      hint: "Being made",
    },
    {
      label: "Quality check",
      count: qc,
      href: "/admin/orders?status=quality_check",
      hint: "Waiting for QC",
    },
    {
      label: "Ready to dispatch",
      count: ready,
      href: "/admin/orders?status=ready_for_dispatch",
      hint: "Passed QC",
    },
  ];

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {queues.map((q) => {
        const body = (
          <>
            <p className="font-mono text-3xl font-medium">{q.count}</p>
            <p className="mt-2 font-semibold">{q.label}</p>
            <p className="text-sm text-graphite">{q.hint}</p>
          </>
        );
        return (
          <li key={q.label}>
            {q.href ? (
              <Link
                href={q.href}
                className="block rounded-md border border-rule bg-card p-5 transition-colors hover:border-ink"
              >
                {body}
              </Link>
            ) : (
              <div className="rounded-md border border-rule bg-card p-5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
