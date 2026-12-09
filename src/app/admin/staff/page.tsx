import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, Loading, PageTitle, Table } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { updateStaff } from "@/features/admin/actions";
import { AddStaffForm } from "@/features/admin/components/forms";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Staff" };

export default function StaffPage() {
  return (
    <>
      <PageTitle
        title="Staff"
        intro="Who can use this dashboard. Admins see everything, including prices and payments. Production staff see jobs, quality checks and dispatch only."
      />
      <Suspense fallback={<Loading />}>
        <StaffList />
      </Suspense>
    </>
  );
}

async function StaffList() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data: staff } = await supabase
    .from("staff_members")
    .select("user_id, role, is_active, created_at")
    .order("created_at");
  const ids = (staff ?? []).map((s) => s.user_id);
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
    : { data: [] };
  const byId = new Map((people ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-8">
      <Table>
        <thead>
          <tr>
            <th>Person</th>
            <th>Role</th>
            <th>Since</th>
            <th>Status</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {(staff ?? []).map((s) => {
            const p = byId.get(s.user_id);
            const self = s.user_id === me.userId;
            return (
              <tr key={s.user_id}>
                <td>
                  {p?.full_name || "—"}
                  {self && <span className="ml-1 text-xs text-graphite">(you)</span>}
                  <span className="block text-xs text-graphite">{p?.email}</span>
                </td>
                <td>{s.role === "admin" ? "Admin" : "Production"}</td>
                <td className="whitespace-nowrap">{formatDate(s.created_at)}</td>
                <td>
                  <Badge tone={s.is_active ? "ok" : "neutral"}>
                    {s.is_active ? "Active" : "Removed"}
                  </Badge>
                </td>
                <td>
                  {!self && (
                    <div className="flex flex-wrap justify-end gap-2">
                      <form action={updateStaff}>
                        <input type="hidden" name="userId" value={s.user_id} />
                        <input
                          type="hidden"
                          name="role"
                          value={s.role === "admin" ? "production" : "admin"}
                        />
                        <button className="rounded-full border border-rule px-3 py-1 text-sm hover:border-ink">
                          Make {s.role === "admin" ? "production" : "admin"}
                        </button>
                      </form>
                      <form action={updateStaff}>
                        <input type="hidden" name="userId" value={s.user_id} />
                        <input
                          type="hidden"
                          name="isActive"
                          value={s.is_active ? "false" : "true"}
                        />
                        <button className="rounded-full border border-rule px-3 py-1 text-sm hover:border-ink">
                          {s.is_active ? "Remove access" : "Restore access"}
                        </button>
                      </form>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      <Card>
        <h2 className="mb-1 font-semibold">Add a staff member</h2>
        <p className="mb-5 text-sm text-graphite">
          They must first create an account on the website with their own email and password. Then
          enter that email here.
        </p>
        <AddStaffForm />
      </Card>
    </div>
  );
}
