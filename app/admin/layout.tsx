import type { Metadata } from "next";
import { AreaShell } from "@/components/app/area-shell";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AreaShell label="Staff dashboard" home="/admin">{children}</AreaShell>;
}
