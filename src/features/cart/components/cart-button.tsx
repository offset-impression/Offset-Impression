"use client";

import Link from "next/link";

import { useCart } from "../store";

/** Header link to the cart, with the number of items in it. */
export function CartButton({ accountId }: { accountId: string }) {
  const { items } = useCart(accountId);
  const n = items.length;
  return (
    <Link
      href="/account/cart"
      className="relative inline-flex h-8 items-center gap-1.5 rounded-full border border-rule px-3 text-sm text-graphite hover:border-ink hover:text-ink"
      aria-label={n ? `Cart, ${n} item${n === 1 ? "" : "s"}` : "Cart"}
    >
      <svg
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="18" cy="20" r="1.4" />
        <path d="M2.5 3h3l2.6 12.2a1.6 1.6 0 0 0 1.6 1.3h8.1a1.6 1.6 0 0 0 1.6-1.2L21.5 7H6.4" />
      </svg>
      <span className="hidden sm:inline">Cart</span>
      {n > 0 && (
        <span className="min-w-5 rounded-full bg-copper px-1.5 text-center font-mono text-xs text-on-copper">
          {n}
        </span>
      )}
    </Link>
  );
}
