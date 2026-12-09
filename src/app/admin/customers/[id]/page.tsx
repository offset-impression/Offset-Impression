import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { removeAccountMember, updateCustomerAccount } from "@/features/admin/actions";
import { AddMemberForm } from "@/features/admin/components/forms";
import { createQuotation } from "@/features/quotations/actions";
import { QuoteStatusBadge } from "@/features/quotations/components/view";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, humanize } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} />
    </Suspense>
  );
}

const pill = "rounded-full border border-rule px-3 py-1.5 text-sm hover:border-ink";

async function QuoteList({ accountId }: { accountId: string }) {
  const supabase = await createClient();
  const { data: quotes } = await supabase
    .from("quotations")
    .select("id, quotation_number, revision, status, valid_until")
    .eq("account_id", accountId)
    .order("created_at", { ascending: false })
    .limit(10);
  if (!quotes?.length) return <p className="text-sm text-graphite">None yet.</p>;
  return (
    <ul className="space-y-2 text-sm">
      {quotes.map((qt) => (
        <li key={qt.id} className="flex items-center justify-between gap-3">
          <Link href={`/admin/quotes/${qt.id}`} className="font-mono text-copper hover:underline">
            {qt.quotation_number}
            {qt.revision > 1 && ` rev ${qt.revision}`}
          </Link>
          <QuoteStatusBadge quote={qt} staff />
        </li>
      ))}
    </ul>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/customers/[id]">["params"] }) {
  const viewer = await requireStaff();
  const isAdmin = viewer.staffRole === "admin";
  const { id } = await params;
  const supabase = await createClient();
  const { data: a } = await supabase
    .from("customer_accounts")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!a) notFound();
  const [{ data: members }, { data: addresses }] = await Promise.all([
    supabase
      .from("customer_members")
      .select("user_id, role, created_at")
      .eq("account_id", id)
      .order("created_at"),
    supabase
      .from("addresses")
      .select("*")
      .eq("account_id", id)
      .order("is_default", { ascending: false }),
  ]);
  const ids = (members ?? []).map((m) => m.user_id);
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, email, phone").in("id", ids)
    : { data: [] };
  const byId = new Map((people ?? []).map((p) => [p.id, p]));

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/customers" className="text-graphite hover:text-ink">
          ← Customers
        </Link>
      </p>
      <PageTitle
        title={a.display_name}
        intro={`${a.account_type === "business" ? "Business" : "Individual"} account · joined ${formatDate(a.created_at)}`}
        actions={
          <div className="space-x-1">
            <Badge tone={a.is_active ? "ok" : "neutral"}>
              {a.is_active ? "Active" : "Disabled"}
            </Badge>
            {a.credit_terms_approved && <Badge tone="info">Credit terms</Badge>}
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-4 font-semibold">People</h2>
            <ul className="divide-y divide-rule">
              {(members ?? []).map((m) => {
                const p = byId.get(m.user_id);
                return (
                  <li
                    key={m.user_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="font-medium">{p?.full_name || "—"}</p>
                      <p className="text-sm text-graphite">
                        {[p?.email, p?.phone].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge>{humanize(m.role)}</Badge>
                      {isAdmin && (
                        <form action={removeAccountMember}>
                          <input type="hidden" name="accountId" value={a.id} />
                          <input type="hidden" name="userId" value={m.user_id} />
                          <button className="text-sm text-danger hover:underline">Remove</button>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {isAdmin && (
              <div className="mt-5 border-t border-rule pt-5">
                <h3 className="mb-3 text-sm font-medium">Add someone to this account</h3>
                <AddMemberForm accountId={a.id} />
              </div>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Delivery addresses</h2>
            {addresses?.length ? (
              <ul className="grid gap-4 sm:grid-cols-2">
                {addresses.map((ad) => (
                  <li key={ad.id} className="rounded-md border border-rule p-4 text-sm">
                    <p className="mb-1 font-medium">
                      {ad.label || ad.recipient_name}
                      {ad.is_default && <Badge className="ml-2">Default</Badge>}
                    </p>
                    <p>{ad.recipient_name}</p>
                    <p>{ad.line1}</p>
                    {ad.line2 && <p>{ad.line2}</p>}
                    <p>{[ad.city, ad.region, ad.postal_code].filter(Boolean).join(", ")}</p>
                    <p>{ad.country}</p>
                    {ad.phone && <p className="mt-1 text-graphite">{ad.phone}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-graphite">No addresses saved.</p>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">Details</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-graphite">Legal name</dt>
                <dd>{a.legal_name ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-graphite">NTN / tax number</dt>
                <dd>{a.tax_registration_no ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-graphite">Billing email</dt>
                <dd>{a.billing_email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-graphite">Phone</dt>
                <dd>{a.phone ?? "—"}</dd>
              </div>
            </dl>
          </Card>
          {isAdmin && (
            <Card>
              <h2 className="mb-3 font-semibold">Quotations</h2>
              <QuoteList accountId={a.id} />
              <form action={createQuotation} className="mt-4">
                <input type="hidden" name="accountId" value={a.id} />
                <button className={pill}>New quotation</button>
              </form>
            </Card>
          )}
          {isAdmin && (
            <Card>
              <h2 className="mb-4 font-semibold">Admin controls</h2>
              <div className="flex flex-wrap gap-2">
                <form action={updateCustomerAccount}>
                  <input type="hidden" name="id" value={a.id} />
                  <input
                    type="hidden"
                    name="creditTerms"
                    value={a.credit_terms_approved ? "false" : "true"}
                  />
                  <button className={pill}>
                    {a.credit_terms_approved ? "Withdraw credit terms" : "Approve credit terms"}
                  </button>
                </form>
                <form action={updateCustomerAccount}>
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="isActive" value={a.is_active ? "false" : "true"} />
                  <button className={pill}>
                    {a.is_active ? "Disable account" : "Enable account"}
                  </button>
                </form>
              </div>
              <p className="mt-4 text-xs text-graphite">
                Credit terms let an admin release this customer&rsquo;s orders to production before
                payment arrives (a note is required each time). The people in a disabled account can
                no longer see or use it.
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
