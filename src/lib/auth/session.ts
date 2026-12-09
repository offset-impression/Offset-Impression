import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export type StaffRole = "admin" | "production";
export type MemberRole = "owner" | "approver" | "member";

export type ViewerAccount = {
  id: string;
  displayName: string;
  accountType: "individual" | "business";
  role: MemberRole;
};

export type Viewer = {
  userId: string;
  email: string;
  fullName: string;
  staffRole: StaffRole | null;
  accounts: ViewerAccount[];
  /** The customer account the person is working in (chosen in the account menu). */
  account: ViewerAccount | null;
};

export const ACTIVE_ACCOUNT_COOKIE = "oi_account";

type RawContext = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  staff_role: StaffRole | null;
  accounts: {
    id: string;
    display_name: string;
    account_type: ViewerAccount["accountType"];
    role: MemberRole;
  }[];
};

async function loadViewer(): Promise<Viewer | null> {
  // Only ever for a real request: the auth client reads the clock and the cookies.
  await connection();
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return null;

  const { data, error } = await supabase.rpc("my_context");
  if (error || !data) {
    // A render that Next.js abandons part-way (a prefetch) cancels its requests: not a real failure.
    if (!/During prerendering/.test(error?.message ?? ""))
      console.error("my_context failed", error);
    return null;
  }
  const ctx = data as unknown as RawContext;
  const accounts: ViewerAccount[] = (ctx.accounts ?? []).map((a) => ({
    id: a.id,
    displayName: a.display_name,
    accountType: a.account_type,
    role: a.role,
  }));
  const chosen = (await cookies()).get(ACTIVE_ACCOUNT_COOKIE)?.value;
  return {
    userId: ctx.user_id,
    email: ctx.email ?? "",
    fullName: ctx.full_name ?? "",
    staffRole: ctx.staff_role,
    accounts,
    account: accounts.find((a) => a.id === chosen) ?? accounts[0] ?? null,
  };
}

/**
 * Who is signed in, once per request. Returns null when signed out.
 * This is for choosing what to show; every read and write is still checked by RLS.
 */
export const getViewer = cache(loadViewer);

/**
 * For actions that change the viewer's accounts or active account and then redirect:
 * the page rendered after the action shares the request's cache, so it must not have
 * been filled with the "before" state.
 */
export async function requireUserUncached(next = "/account"): Promise<Viewer> {
  const viewer = await loadViewer();
  if (!viewer) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function requireUser(next = "/account"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return viewer;
}

/** Customer pages: signed in and with a customer account (otherwise onboarding). */
export async function requireAccount(next = "/account") {
  const viewer = await requireUser(next);
  if (!viewer.account) redirect("/onboarding");
  return { ...viewer, account: viewer.account };
}

/** Staff pages. Non-staff get a 404 so the admin area is not advertised. */
export async function requireStaff() {
  const viewer = await requireUser("/admin");
  if (!viewer.staffRole) notFound();
  return { ...viewer, staffRole: viewer.staffRole };
}

export async function requireAdmin() {
  const viewer = await requireStaff();
  if (viewer.staffRole !== "admin") notFound();
  return viewer;
}

/** Owners and approvers may accept quotations and approve proofs. */
export function canApprove(account: ViewerAccount) {
  return account.role === "owner" || account.role === "approver";
}
