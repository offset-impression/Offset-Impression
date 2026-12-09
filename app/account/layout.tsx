import type { Metadata } from "next";
import { AreaShell } from "@/components/app/area-shell";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return <AreaShell label="Customer portal" home="/account">{children}</AreaShell>;
}
