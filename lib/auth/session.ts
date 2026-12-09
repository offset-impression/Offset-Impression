import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export type Permission =
  | "customers.view" | "customers.edit"
  | "enquiries.view" | "enquiries.edit"
  | "quotations.view" | "quotations.edit" | "quotations.approve"
  | "orders.view_all" | "orders.view_assigned" | "orders.edit" | "orders.update_status"
  | "files.view" | "files.edit"
  | "finance.view" | "invoices.edit" | "payments.record" | "payments.verify"
  | "products.edit" | "staff.manage" | "settings.edit" | "activity.view";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string | null;
  kind: "customer" | "staff";
  customerId: string | null;
  isActive: boolean;
  permissions: Permission[];
};

/**
 * The logged-in user, verified with Supabase Auth, read once per request.
 * Returns null when nobody is logged in. This is the single place the app
 * reads the session (the "data access layer").
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) return null;

  const [{ data: profile }, { data: perms }] = await Promise.all([
    supabase.from("profiles").select("full_name, kind, customer_id, is_active").eq("id", claims.sub).single(),
    supabase.rpc("my_permissions"),
  ]);
  if (!profile) return null;

  return {
    id: claims.sub,
    email: (claims.email as string | undefined) ?? "",
    fullName: profile.full_name,
    kind: profile.kind,
    customerId: profile.customer_id,
    isActive: profile.is_active,
    permissions: ((perms as string[] | null) ?? []) as Permission[],
  };
});

export function can(user: CurrentUser | null, permission: Permission) {
  return Boolean(user?.isActive && user.kind === "staff" && user.permissions.includes(permission));
}

/** Any logged-in, active user; otherwise send them to the login page. */
export async function requireUser(next = "/account") {
  const user = await getCurrentUser();
  if (!user || !user.isActive) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Customer portal access. Staff are sent to the dashboard. */
export async function requireCustomer() {
  const user = await requireUser("/account");
  if (user.kind === "staff") redirect("/admin");
  return user;
}

/** Staff dashboard access, optionally requiring a specific permission. */
export async function requireStaff(permission?: Permission) {
  const user = await requireUser("/admin");
  if (user.kind !== "staff") redirect("/account");
  if (permission && !can(user, permission)) redirect("/admin?denied=1");
  return user;
}
