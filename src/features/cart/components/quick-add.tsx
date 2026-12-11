"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { EnquiryFields } from "@/features/catalogue/components/enquiry-fields";
import type { FormDefinition } from "@/features/catalogue/form-definition";
import { checkProductAnswers } from "@/features/enquiries/actions";

import { useCart } from "../store";

type Product = {
  id: string;
  slug: string;
  name: string;
  image: string | null;
  definition: FormDefinition;
};

/**
 * "Add to cart" in one step: a small window asks only the required questions; the rest
 * sit under "More options". The cart count updates without leaving the page.
 */
export function QuickAdd({
  accountId,
  product,
  autoOpen = false,
}: {
  accountId: string;
  product: Product;
  autoOpen?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const more = useRef<HTMLDetailsElement>(null);
  const cart = useCart(accountId);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>();
  const [added, setAdded] = useState(false);
  const [busy, start] = useTransition();

  const required = product.definition.filter((f) => f.required);
  const optional = product.definition.filter((f) => !f.required);

  const open = () => {
    setErrors({});
    setMessage(undefined);
    form.current?.reset();
    dialog.current?.showModal();
  };

  useEffect(() => {
    if (autoOpen) {
      dialog.current?.showModal();
      dialog.current?.scrollIntoView({ block: "center" });
    }
  }, [autoOpen]);

  const submit = (el: HTMLFormElement) =>
    start(async () => {
      setMessage(undefined);
      const data = new FormData(el);
      const result = await checkProductAnswers(data);
      if (!result.ok) {
        const fieldErrors = Object.fromEntries(
          Object.entries(result.fieldErrors ?? {})
            .filter(([k]) => k.startsWith("f."))
            .map(([k, v]) => [k.slice(2), v]),
        );
        setErrors(fieldErrors);
        setMessage(result.message);
        if (optional.some((f) => fieldErrors[f.key]) && more.current) more.current.open = true;
        return;
      }
      cart.add({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        entries: [...data.entries()].filter((e): e is [string, string] => typeof e[1] === "string"),
        summary: result.summary,
      });
      dialog.current?.close();
      setAdded(true);
      window.setTimeout(() => setAdded(false), 4000);
    });

  return (
    <>
      <Button size="sm" onClick={open}>
        {added ? "Added ✓" : "Add to cart"}
      </Button>

      {added && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-5 z-50 mx-auto flex max-w-md animate-rise items-center justify-between gap-4 rounded-full border border-rule bg-card px-5 py-3 text-sm shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)]"
        >
          <span>
            <span className="text-ok">✓</span> {product.name} added
          </span>
          <Link href="/account/cart" className="font-medium text-copper hover:underline">
            View cart →
          </Link>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-labelledby={`qa-${product.slug}`}
        className="m-auto w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-rule bg-paper p-0 text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <form
          ref={form}
          noValidate
          className="max-h-[85dvh] space-y-5 overflow-y-auto p-6"
          onSubmit={(e) => {
            e.preventDefault();
            submit(e.currentTarget);
          }}
        >
          <div className="flex items-start gap-4">
            {product.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image}
                alt=""
                className="size-16 shrink-0 rounded-sm object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <h2 id={`qa-${product.slug}`} className="text-lg font-semibold">
                {product.name}
              </h2>
              <p className="text-sm text-graphite">
                Just the basics. We will ask about anything else when we quote.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current?.close()}
              className="text-xl leading-none text-graphite hover:text-ink"
            >
              ×
            </button>
          </div>

          {message && <Notice tone="danger">{message}</Notice>}
          <input type="hidden" name="productId" value={product.id} />
          <EnquiryFields definition={required} errors={errors} idPrefix={`r-${product.slug}`} />

          {optional.length > 0 && (
            <details ref={more} className="group rounded-md border border-rule">
              <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium select-none">
                <span className="mr-2 inline-block transition-transform group-open:rotate-90">
                  ›
                </span>
                More options (optional)
              </summary>
              <div className="border-t border-rule p-4">
                <EnquiryFields
                  definition={optional}
                  errors={errors}
                  idPrefix={`o-${product.slug}`}
                />
              </div>
            </details>
          )}

          <div className="flex items-center gap-3 pt-1">
            <Button type="submit" disabled={busy} className="flex-1">
              {busy ? "Adding…" : "Add to cart"}
            </Button>
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              Cancel
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
