"use client";

import { useSyncExternalStore } from "react";

/**
 * The quotation cart: products the customer has filled in, kept in this browser until they
 * send them. Each item holds the form answers exactly as the product form posted them, so
 * sending re-uses the normal enquiry action and its server-side checks.
 */
export type CartItem = {
  id: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  /** Form entries (name, value) as posted by the product form. */
  entries: [string, string][];
  /** Question and answer pairs, for showing in the cart. */
  summary: [string, string][];
  addedAt: number;
};

const EVENT = "oi-cart-change";
const key = (accountId: string) => `oi-cart:${accountId}`;
const EMPTY: CartItem[] = [];
const cache = new Map<string, { raw: string | null; items: CartItem[] }>();

function read(accountId: string): CartItem[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = window.localStorage.getItem(key(accountId));
  const hit = cache.get(accountId);
  if (hit && hit.raw === raw) return hit.items;
  let items: CartItem[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) items = parsed as CartItem[];
  } catch {
    items = EMPTY;
  }
  cache.set(accountId, { raw, items });
  return items;
}

function write(accountId: string, items: CartItem[]) {
  window.localStorage.setItem(key(accountId), JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useCart(accountId: string) {
  const items = useSyncExternalStore(
    subscribe,
    () => read(accountId),
    () => EMPTY,
  );
  return {
    items,
    add: (item: Omit<CartItem, "id" | "addedAt">) =>
      write(accountId, [
        ...read(accountId),
        { ...item, id: crypto.randomUUID(), addedAt: Date.now() },
      ]),
    remove: (id: string) =>
      write(
        accountId,
        read(accountId).filter((i) => i.id !== id),
      ),
    keepOnly: (ids: string[]) =>
      write(
        accountId,
        read(accountId).filter((i) => ids.includes(i.id)),
      ),
    clear: () => write(accountId, []),
  };
}
