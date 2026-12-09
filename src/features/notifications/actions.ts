"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
/** Only in-app paths, never another site (the database checks this too). */
const safePath = (p: string | null, fallback: string) =>
  p && p.startsWith("/") && !p.startsWith("//") ? p : fallback;

function refresh() {
  revalidatePath("/account", "layout");
  revalidatePath("/admin", "layout");
}

/** Marks one notification read and opens what it is about. */
export async function openNotification(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const back = str(formData, "back") || "/account";
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .select("link_path")
    .maybeSingle();
  refresh();
  redirect(safePath(data?.link_path ?? null, back));
}

export async function markAllRead() {
  await requireUser();
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);
  refresh();
}

export async function clearRead() {
  await requireUser();
  const supabase = await createClient();
  await supabase.from("notifications").delete().not("read_at", "is", null);
  refresh();
}
