"use client";

import { usePathname } from "next/navigation";

import { PageArt, type ArtKind } from "@/components/site/page-art";

/** Which print motion graphic sits beside the page title, by section of the site. */
const BY_SECTION: [prefix: string, kind: ArtKind][] = [
  ["/account/enquiries", "dieline"],
  ["/account/quotes", "fan"],
  ["/account/orders", "carton"],
  ["/account/notifications", "register"],
  ["/account/profile", "rosette"],
  ["/account/addresses", "pile"],
  ["/account", "rosette"],
  ["/admin/quote-requests", "dieline"],
  ["/admin/enquiries", "dieline"],
  ["/admin/quotes", "fan"],
  ["/admin/orders", "carton"],
  ["/admin/production", "rollers"],
  ["/admin/dispatch", "pile"],
  ["/admin/payments", "register"],
  ["/admin/catalogue", "carton"],
  ["/admin/customers", "rosette"],
  ["/admin/partners", "rollers"],
  ["/admin/staff", "rosette"],
  ["/admin/notifications", "register"],
  ["/admin/audit", "register"],
  ["/admin/settings", "flywheel"],
  ["/admin", "flywheel"],
];

export function SectionArt({ kind, className }: { kind?: ArtKind; className?: string }) {
  const path = usePathname();
  const chosen =
    kind ?? BY_SECTION.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1];
  return <PageArt kind={chosen ?? "register"} className={className} />;
}
