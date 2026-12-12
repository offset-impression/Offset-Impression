import type { Metadata } from "next";
import { Suspense } from "react";

import { AppShell, Loading } from "@/components/app/shell";
import { CartButton } from "@/features/cart/components/cart-button";
import { NotificationBell } from "@/features/notifications/components/bell";
import { switchAccount } from "@/features/accounts/actions";
import { requireAccount } from "@/lib/auth/session";
import { WhatsAppFloat } from "@/components/site/whatsapp";
import { getCompanyProfile, whatsappLink } from "@/lib/site/company";

export const metadata: Metadata = {
  title: { default: "Your account", template: "%s · Your account" },
  robots: { index: false },
};

const ACCOUNT_NAV = [
  { href: "/account", label: "Products", exact: true },
  { href: "/account/cart", label: "Cart" },
  { href: "/account/enquiries", label: "Enquiries" },
  { href: "/account/quotes", label: "Quotations" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/addresses", label: "Addresses" },
];

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <Suspense fallback={<Loading />}>
      <AccountFrame>{children}</AccountFrame>
    </Suspense>
  );
}

async function AccountFrame({ children }: { children: React.ReactNode }) {
  const [viewer, company] = await Promise.all([requireAccount(), getCompanyProfile()]);
  const switcher =
    viewer.accounts.length > 1 ? (
      <form action={switchAccount} className="flex items-center gap-1.5">
        <label htmlFor="accountId" className="sr-only">
          Account
        </label>
        <select
          id="accountId"
          name="accountId"
          defaultValue={viewer.account.id}
          className="h-8 max-w-40 rounded-md border border-rule bg-paper px-2 text-sm"
        >
          {viewer.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.displayName}
            </option>
          ))}
        </select>
        <button type="submit" className="text-sm text-copper hover:underline">
          Switch
        </button>
      </form>
    ) : (
      <span className="hidden max-w-40 truncate text-sm font-medium sm:inline">
        {viewer.account.displayName}
      </span>
    );

  return (
    <AppShell
      label="Customer account"
      home="/account"
      nav={[
        ...ACCOUNT_NAV,
        ...(viewer.staffRole ? [{ href: "/admin", label: "Staff dashboard →" }] : []),
      ]}
      user={{ name: viewer.fullName, email: viewer.email }}
      bell={
        <>
          <CartButton accountId={viewer.account.id} />
          <Suspense fallback={null}>
            <NotificationBell href="/account/notifications" />
          </Suspense>
        </>
      }
      switcher={switcher}
    >
      {children}
      <WhatsAppFloat
        href={whatsappLink(
          company.whatsapp,
          "Hello Offset Impression, I need help with my account.",
        )}
      />
    </AppShell>
  );
}
