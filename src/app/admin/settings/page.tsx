import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { SiteSettingsForm } from "@/features/admin/components/forms";
import { BankForm } from "@/features/payments/components/forms";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageTitle
        title="Settings"
        intro="Contact details for the public website, and bank details for customers. Leave a box empty and “To be added” is shown instead."
      />
      <Suspense fallback={<Loading />}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: s }, { data: b }] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", true).maybeSingle(),
    supabase.from("payment_settings").select("*").eq("id", true).maybeSingle(),
  ]);
  return (
    <div className="max-w-3xl space-y-6">
      <Card>
        <SiteSettingsForm
          initial={{
            phone: s?.phone ?? "",
            whatsapp: s?.whatsapp ?? "",
            email: s?.email ?? "",
            address: s?.address ?? "",
            businessHours: s?.business_hours ?? "",
          }}
        />
      </Card>
      <Card>
        <h2 className="font-semibold">Bank details for customers</h2>
        <p className="mb-5 text-sm text-graphite">
          Shown only to signed-in customers on their orders. Leave empty to show “To be added”.
        </p>
        <BankForm
          initial={{
            bankName: b?.bank_name ?? "",
            accountTitle: b?.account_title ?? "",
            accountNumber: b?.account_number ?? "",
            iban: b?.iban ?? "",
            instructions: b?.instructions ?? "",
          }}
        />
      </Card>
    </div>
  );
}
