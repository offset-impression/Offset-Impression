import type { NavItem } from "@/components/app/nav-links";
import type { StaffRole } from "@/lib/auth/session";

type Item = NavItem & { adminOnly?: boolean };

const ITEMS: Item[] = [
  { href: "/admin", label: "Work queues", exact: true },
  { href: "/admin/enquiries", label: "Enquiries" },
  { href: "/admin/quotes", label: "Quotations", adminOnly: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/production", label: "Production" },
  { href: "/admin/dispatch", label: "Dispatch" },
  { href: "/admin/payments", label: "Payments", adminOnly: true },
  { href: "/admin/quote-requests", label: "Website requests" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/catalogue", label: "Catalogue", adminOnly: true },
  { href: "/admin/partners", label: "Partners", adminOnly: true },
  { href: "/admin/staff", label: "Staff", adminOnly: true },
  { href: "/admin/audit", label: "Audit log", adminOnly: true },
  { href: "/admin/settings", label: "Settings", adminOnly: true },
];

export function adminNav(role: StaffRole): NavItem[] {
  return ITEMS.filter((i) => role === "admin" || !i.adminOnly).map(({ href, label, exact }) => ({
    href,
    label,
    exact,
  }));
}
