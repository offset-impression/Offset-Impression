"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore, useTransition } from "react";

import { Button, LinkButton } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { submitProductEnquiry } from "@/features/enquiries/actions";

import { useCart } from "../store";

type Address = { id: string; label: string };
type Sent = { name: string; enquiryId: string };

const noop = () => () => {};

export function CartView({
  accountId,
  addresses,
  added,
}: {
  accountId: string;
  addresses: Address[];
  added: boolean;
}) {
  const { items, remove, keepOnly } = useCart(accountId);
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [busy, start] = useTransition();
  const [sent, setSent] = useState<Sent[]>([]);
  const [failed, setFailed] = useState<Record<string, string>>({});
  const [requiredBy, setRequiredBy] = useState("");
  const [deliveryAddressId, setDeliveryAddressId] = useState(addresses[0]?.id ?? "");
  const [notes, setNotes] = useState("");

  const send = () =>
    start(async () => {
      const done: Sent[] = [];
      const errors: Record<string, string> = {};
      for (const item of items) {
        const data = new FormData();
        for (const [k, v] of item.entries) data.append(k, v);
        if (requiredBy) data.set("requiredBy", requiredBy);
        if (deliveryAddressId) data.set("deliveryAddressId", deliveryAddressId);
        if (notes.trim()) {
          const own = String(data.get("notes") ?? "").trim();
          data.set("notes", own ? `${own}\n\n${notes.trim()}` : notes.trim());
        }
        const result = await submitProductEnquiry(data);
        if (result.ok) done.push({ name: item.name, enquiryId: result.enquiryId });
        else errors[item.id] = result.message;
      }
      setSent((s) => [...s, ...done]);
      setFailed(errors);
      keepOnly(Object.keys(errors));
    });

  if (!ready) return null;

  if (!items.length) {
    return sent.length ? (
      <Notice tone="ok" title={`Sent: ${sent.length} enquir${sent.length === 1 ? "y" : "ies"}.`}>
        <p>We will reply with a quotation for each item. You can add artwork files to each one.</p>
        <ul className="mt-3 space-y-1">
          {sent.map((s) => (
            <li key={s.enquiryId}>
              <Link href={`/account/enquiries/${s.enquiryId}`} className="underline">
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </Notice>
    ) : (
      <div className="rounded-md border border-dashed border-rule p-10 text-center">
        <p className="text-graphite">Your cart is empty.</p>
        <LinkButton href="/account#products" size="sm" className="mt-4">
          Browse products
        </LinkButton>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        {added && !busy && <Notice tone="ok">Added to your cart.</Notice>}
        {sent.length > 0 && (
          <Notice tone="ok">
            Sent {sent.length}. The items below could not be sent yet; check them and try again.
          </Notice>
        )}
        <ul className="space-y-4">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex animate-rise gap-4 rounded-md border border-rule bg-card p-4"
            >
              <div className="relative size-24 shrink-0 overflow-hidden rounded-sm bg-paper-2 sm:size-28">
                {item.image && (
                  <Image src={item.image} alt="" fill sizes="112px" className="object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold">{item.name}</h3>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    disabled={busy}
                    className="text-sm text-graphite hover:text-danger"
                  >
                    Remove
                  </button>
                </div>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
                  {item.summary.slice(0, 6).map(([q, a]) => (
                    <div key={q} className="contents">
                      <dt className="text-graphite">{q}</dt>
                      <dd className="truncate">{a}</dd>
                    </div>
                  ))}
                </dl>
                {failed[item.id] && (
                  <p className="mt-2 text-sm text-danger">
                    {failed[item.id]}{" "}
                    <Link
                      href={`/account/enquiries/new?product=${item.slug}`}
                      className="underline"
                    >
                      Fill it in again
                    </Link>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <Link href="/account#products" className="inline-block text-sm text-copper hover:underline">
          + Add another product
        </Link>
      </div>

      <aside className="lg:col-span-5">
        <div className="sticky top-24 space-y-5 rounded-md border border-rule bg-card p-5">
          <h2 className="font-semibold">
            {items.length} item{items.length === 1 ? "" : "s"} in your cart
          </h2>
          <p className="text-sm text-graphite">
            Send your cart and we reply with prices. Nothing is charged now.
          </p>
          <Button onClick={send} disabled={busy} size="lg" className="w-full">
            {busy ? "Sending…" : "Request quotation"}
          </Button>
          <details className="group rounded-md border border-rule">
            <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium select-none">
              <span className="mr-2 inline-block transition-transform group-open:rotate-90">›</span>
              Delivery date, address and note (optional)
            </summary>
            <div className="space-y-4 border-t border-rule p-4">
              <Field label="Date you need it by" htmlFor="cart-date" optional>
                <Input
                  id="cart-date"
                  type="date"
                  value={requiredBy}
                  onChange={(e) => setRequiredBy(e.target.value)}
                />
              </Field>
              <Field
                label="Deliver to"
                htmlFor="cart-address"
                optional
                hint={
                  addresses.length ? undefined : "Add addresses under Addresses in your account."
                }
              >
                <Select
                  id="cart-address"
                  value={deliveryAddressId}
                  onChange={(e) => setDeliveryAddressId(e.target.value)}
                >
                  <option value="">Decide later</option>
                  {addresses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Note for the whole order" htmlFor="cart-notes" optional>
                <Textarea
                  id="cart-notes"
                  value={notes}
                  maxLength={2000}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
            </div>
          </details>
          <p className="text-xs text-graphite">
            Next: you accept the quotation, pay by JazzCash and upload the receipt on the order,
            then we print and deliver.
          </p>
        </div>
      </aside>
    </div>
  );
}
