"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { siteSettingsSchema, staffSchema, orNull } from "@/features/accounts/schemas";
import { formValues, invalid, type ActionState } from "@/lib/action";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

// ---------------------------------------------------------------------------
// Staff (admins only). People sign up first; an admin then gives them a role.
// ---------------------------------------------------------------------------

export async function addStaff(_: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const values = formValues(formData, ["email", "role"]);
  const parsed = staffSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const supabase = await createClient();
  const { data: person } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", parsed.data.email)
    .maybeSingle();
  if (!person) {
    return {
      ok: false,
      message:
        "No one has signed up with that email yet. Ask them to create an account on the website first, then add them here.",
      values,
    };
  }
  const { error } = await supabase.from("staff_members").upsert({
    user_id: person.id,
    role: parsed.data.role,
    is_active: true,
    created_by: admin.userId,
  });
  if (error) return { ok: false, message: friendlyError(error), values };
  revalidatePath("/admin/staff");
  return { ok: true, message: `${parsed.data.email} can now use the dashboard.` };
}

export async function updateStaff(formData: FormData) {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  if (userId === admin.userId) return; // never lock yourself out
  const role = String(formData.get("role") ?? "");
  const active = formData.get("isActive");
  const patch: { role?: "admin" | "production"; is_active?: boolean } = {};
  if (role === "admin" || role === "production") patch.role = role;
  if (active === "true" || active === "false") patch.is_active = active === "true";
  const supabase = await createClient();
  await supabase.from("staff_members").update(patch).eq("user_id", userId);
  revalidatePath("/admin/staff");
}

// ---------------------------------------------------------------------------
// Public contact details (admins only)
// ---------------------------------------------------------------------------

export async function updateSiteSettings(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const values = formValues(formData, ["phone", "whatsapp", "email", "address", "businessHours"]);
  const parsed = siteSettingsSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("site_settings")
    .update({
      phone: orNull(d.phone),
      whatsapp: orNull(d.whatsapp),
      email: orNull(d.email),
      address: orNull(d.address),
      business_hours: orNull(d.businessHours),
    })
    .eq("id", true);
  if (error) return { ok: false, message: friendlyError(error), values };
  revalidateTag("site-settings", "max");
  return { ok: true, message: "Saved. The website shows the new details within a minute." };
}

// ---------------------------------------------------------------------------
// Website quote requests (all staff)
// ---------------------------------------------------------------------------

const QR_STATUSES = ["new", "contacted", "converted", "closed", "spam"] as const;

export async function setQuoteRequestStatus(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (!QR_STATUSES.includes(status as (typeof QR_STATUSES)[number])) return;
  const supabase = await createClient();
  await supabase
    .from("quote_requests")
    .update({ status: status as (typeof QR_STATUSES)[number] })
    .eq("id", id);
  revalidatePath("/admin/quote-requests");
  revalidatePath(`/admin/quote-requests/${id}`);
}

/** Signed link (5 minutes) to download a file attached to a quote request. */
export async function quoteRequestFileUrl(path: string) {
  await requireStaff();
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("quote-request-files")
    .createSignedUrl(path, 300, { download: true });
  return data?.signedUrl ?? null;
}

// ---------------------------------------------------------------------------
// Customer accounts (admins only)
// ---------------------------------------------------------------------------

export async function updateCustomerAccount(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const patch: { is_active?: boolean; credit_terms_approved?: boolean } = {};
  const active = formData.get("isActive");
  const credit = formData.get("creditTerms");
  if (active === "true" || active === "false") patch.is_active = active === "true";
  if (credit === "true" || credit === "false") patch.credit_terms_approved = credit === "true";
  const supabase = await createClient();
  await supabase.from("customer_accounts").update(patch).eq("id", id);
  revalidatePath(`/admin/customers/${id}`);
}

export async function addAccountMember(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const accountId = String(formData.get("accountId"));
  const values = formValues(formData, ["email", "role"]);
  const role = values.role;
  if (!["owner", "approver", "member"].includes(role)) {
    return { ok: false, fieldErrors: { role: "Please choose a role." }, values };
  }
  const supabase = await createClient();
  const { data: person } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", values.email.toLowerCase())
    .maybeSingle();
  if (!person) {
    return {
      ok: false,
      message: "No one has signed up with that email yet. Ask them to create an account first.",
      values,
    };
  }
  const { error } = await supabase.from("customer_members").upsert({
    account_id: accountId,
    user_id: person.id,
    role: role as "owner" | "approver" | "member",
  });
  if (error) return { ok: false, message: friendlyError(error), values };
  revalidatePath(`/admin/customers/${accountId}`);
  return { ok: true, message: "Member added." };
}

export async function removeAccountMember(formData: FormData) {
  await requireAdmin();
  const accountId = String(formData.get("accountId"));
  const supabase = await createClient();
  await supabase
    .from("customer_members")
    .delete()
    .eq("account_id", accountId)
    .eq("user_id", String(formData.get("userId")));
  revalidatePath(`/admin/customers/${accountId}`);
}
