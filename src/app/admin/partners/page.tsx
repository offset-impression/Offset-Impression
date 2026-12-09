import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, EmptyState, Loading, PageTitle } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { setPartnerActive } from "@/features/production/actions";
import { PartnerForm } from "@/features/production/components/forms";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Partners" };

export default function PartnersPage() {
  return (
    <>
      <PageTitle
        title="Production partners"
        intro="Outside printers or finishers you send work to. Partners are only chosen on job cards; customers never see them."
      />
      <Suspense fallback={<Loading />}>
        <Partners />
      </Suspense>
    </>
  );
}

async function Partners() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: partners } = await supabase
    .from("production_partners")
    .select("id, name, contact_name, phone, email, capabilities_note, is_active")
    .order("name");

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="mb-4 font-semibold">Add a partner</h2>
        <PartnerForm
          initial={{ name: "", contactName: "", phone: "", email: "", capabilities: "" }}
        />
      </Card>
      {partners?.length ? (
        partners.map((p) => (
          <Card key={p.id}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{p.name}</h2>
              <div className="flex items-center gap-3">
                <Badge tone={p.is_active ? "ok" : "neutral"}>
                  {p.is_active ? "Active" : "Inactive"}
                </Badge>
                <form action={setPartnerActive}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="active" value={p.is_active ? "false" : "true"} />
                  <button type="submit" className="text-sm text-copper hover:underline">
                    {p.is_active ? "Deactivate" : "Reactivate"}
                  </button>
                </form>
              </div>
            </div>
            <PartnerForm
              id={p.id}
              initial={{
                name: p.name,
                contactName: p.contact_name ?? "",
                phone: p.phone ?? "",
                email: p.email ?? "",
                capabilities: p.capabilities_note ?? "",
              }}
            />
          </Card>
        ))
      ) : (
        <EmptyState>No partners yet.</EmptyState>
      )}
    </div>
  );
}
