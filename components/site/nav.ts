export const MAIN_NAV = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export const FOOTER_COMPANY = [
  { href: "/about", label: "About us" },
  { href: "/capabilities", label: "Capabilities" },
  { href: "/industries", label: "Industries" },
  { href: "/process", label: "How we work" },
  { href: "/bulk-orders", label: "Bulk orders" },
] as const;

export const FOOTER_HELP = [
  { href: "/quote", label: "Request a quote" },
  { href: "/contact", label: "Contact" },
  { href: "/login", label: "Customer login" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms & conditions" },
] as const;
