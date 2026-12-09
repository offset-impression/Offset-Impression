import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { SiteSettingsForm } from "@/features/admin/components/forms";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Website details" };

export default function SettingsPage() {
  return (
    <>
      <PageTitle
        title="Website details"
        intro="Contact details shown on the public website. Leave a box empty and the website shows “To be added” instead."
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
  const { data: s } = await supabase.from("site_settings").select("*").eq("id", true).maybeSingle();
  return (
    <Card className="max-w-3xl">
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
  );
}
