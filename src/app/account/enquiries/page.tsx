import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { LinkButton } from "@/components/ui/button";
import { EnquiryStatusBadge } from "@/features/enquiries/components/details";
import { requireAccount } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Enquiries" };

export default function EnquiriesPage() {
  return (
    <>
      <PageTitle
        title="Enquiries"
        intro="Requests for a quotation. We reply with a quotation you can accept or decline."
        actions={<LinkButton href="/account/enquiries/new">New enquiry</LinkButton>}
      />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const viewer = await requireAccount("/account/enquiries");
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("enquiries")
    .select("id, enquiry_number, title, status, created_at")
    .eq("account_id", viewer.account!.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (!rows?.length) {
    return (
      <EmptyState>
        No enquiries yet.{" "}
        <Link href="/account/enquiries/new" className="text-copper hover:underline">
          Ask for a quotation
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
          <th>What</th>
          <th>Sent</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>
              <Link
                href={`/account/enquiries/${r.id}`}
                className="font-mono text-copper hover:underline"
              >
                {r.enquiry_number}
              </Link>
            </td>
            <td>{r.title}</td>
            <td className="whitespace-nowrap">{formatDate(r.created_at)}</td>
            <td>
              <EnquiryStatusBadge status={r.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
