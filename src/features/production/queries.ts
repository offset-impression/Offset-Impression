import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Job card columns: no prices, so production staff only see what they need. */
export const JOB_COLUMNS =
  "id, job_number, order_id, order_item_id, status, route, partner_id, artwork_version_id, quantity, instructions, planned_start, planned_due, assigned_to, started_at, completed_at, created_at, production_partners(id, name, phone, contact_name), orders(id, order_number, status, estimated_dispatch_date, delivery_address, customer_accounts(display_name)), order_items(id, line_no, description, specifications, quantity, unit, requires_artwork, approved_artwork_version_id), artwork_versions(id, version_no, file_name, kind)";

/** Active partners and the staff a job can be assigned to (admins see everyone, others themselves). */
export async function jobOptions(supabase: Client) {
  const [{ data: partners }, { data: staff }] = await Promise.all([
    supabase.from("production_partners").select("id, name").eq("is_active", true).order("name"),
    supabase.from("staff_members").select("user_id").eq("is_active", true),
  ]);
  const ids = (staff ?? []).map((s) => s.user_id);
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
    : { data: [] };
  return {
    partners: (partners ?? []).map((p) => ({ id: p.id, label: p.name })),
    people: (people ?? [])
      .map((p) => ({ id: p.id, label: p.full_name || p.email || "Staff member" }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  };
}

/** Name for a user id (profiles are readable by staff). */
export async function personName(supabase: Client, id: string | null) {
  if (!id) return null;
  const { data } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", id)
    .maybeSingle();
  return data ? data.full_name || data.email : null;
}
