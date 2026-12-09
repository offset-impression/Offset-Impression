import type { Metadata } from "next";
import { Suspense } from "react";

import { AppShell, Loading } from "@/components/app/shell";
import { NotificationBell } from "@/features/notifications/components/bell";
import { adminNav } from "@/features/admin/nav";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard" },
  robots: { index: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<Loading />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: React.ReactNode }) {
  const viewer = await requireStaff();
  return (
    <AppShell
      label={viewer.staffRole === "admin" ? "Dashboard · Admin" : "Dashboard · Production"}
      home="/admin"
      nav={[
        ...adminNav(viewer.staffRole),
        ...(viewer.accounts.length ? [{ href: "/account", label: "My customer account →" }] : []),
      ]}
      user={{ name: viewer.fullName, email: viewer.email }}
      bell={
        <Suspense fallback={null}>
          <NotificationBell href="/admin/notifications" />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
