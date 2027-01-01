import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { LinkButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { formDefinitionSchema } from "@/features/catalogue/form-definition";
import { getCatalogue } from "@/features/catalogue/queries";
import { QuickAdd } from "@/features/cart/components/quick-add";
import { NeedsAction } from "@/features/orders/components/needs-action";
import { requireAccount } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default function AccountHome({ searchParams }: PageProps<"/account">) {
  return (
    <Suspense fallback={<Loading />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

const STEPS = [
  ["Add to cart", "Choose products and fill in size, quantity and finish."],
  ["Get a quotation", "We price each item and send you a written quotation."],
  ["Accept and pay", "Accept the quotation, then pay by JazzCash and upload the receipt."],
  ["We print and deliver", "Approve the artwork proof, then follow your order here."],
] as const;

async function Overview({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const params = await searchParams;
  const viewer = await requireAccount(
    typeof params.add === "string" ? `/account?add=${encodeURIComponent(params.add)}` : "/account",
  );
  const supabase = await createClient();
  const [catalogue, { data: pay }, { data: forms }] = await Promise.all([
    getCatalogue(),
    supabase
      .from("payment_settings")
      .select("bank_name, account_title, account_number")
      .maybeSingle(),
    supabase.from("products").select("id, slug, enquiry_form").eq("is_active", true),
  ]);
  const formBySlug = new Map(
    (forms ?? []).map((f) => [
      f.slug,
      { id: f.id, definition: formDefinitionSchema.safeParse(f.enquiry_form).data ?? [] },
    ]),
  );
  const addSlug = typeof params.add === "string" ? params.add : undefined;
  const firstName = viewer.fullName.split(" ")[0] || "there";
  const products = catalogue.products.filter((p) => !p.isSample);

  return (
    <>
      <PageTitle
        title={`Hello, ${firstName}`}
        intro="Add what you need to your cart, then send it. We reply with prices."
        actions={
          <LinkButton href="/account/cart" variant="secondary" size="sm">
            View cart
          </LinkButton>
        }
      />
      {params.welcome === "1" && (
        <Notice tone="ok" className="mb-6" title="Your account is ready.">
          Add a delivery address, then add products to your cart for a quotation.
        </Notice>
      )}
      {params.password === "updated" && (
        <Notice tone="ok" className="mb-6">
          Your password has been changed.
        </Notice>
      )}

      <Suspense fallback={null}>
        <NeedsAction account={viewer.account} />
      </Suspense>

      <ol className="mb-10 grid stagger gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="rounded-md border border-rule bg-card p-4">
            <span className="font-mono text-xs text-copper">{String(i + 1).padStart(2, "0")}</span>
            <h2 className="mt-2 text-sm font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-graphite">{text}</p>
          </li>
        ))}
      </ol>

      <section id="products" className="scroll-mt-24">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold">Our products</h2>
          <Link
            href="/account/enquiries/new?type=custom"
            className="text-sm text-copper hover:underline"
          >
            Need something else? Custom request →
          </Link>
        </div>
        <div className="grid stagger gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <article
              key={p.slug}
              className="group flex flex-col overflow-hidden rounded-md border border-rule bg-card"
            >
              <Link
                href={`/account/enquiries/new?product=${p.slug}`}
                className="relative block aspect-[4/3] overflow-hidden bg-paper-2"
              >
                {p.images[0] && (
                  <Image
                    src={p.images[0].url}
                    alt={p.images[0].alt}
                    fill
                    sizes="(min-width: 1280px) 25vw, (min-width: 640px) 40vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                )}
                <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-[#f1ece3] backdrop-blur">
                  {p.categoryName}
                </span>
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-semibold">{p.name}</h3>
                {p.summary && (
                  <p className="mt-1 line-clamp-2 text-sm text-graphite">{p.summary}</p>
                )}
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  {formBySlug.get(p.slug) ? (
                    <QuickAdd
                      accountId={viewer.account.id}
                      autoOpen={addSlug === p.slug}
                      product={{
                        id: formBySlug.get(p.slug)!.id,
                        slug: p.slug,
                        name: p.name,
                        image: p.images[0]?.url ?? null,
                        definition: formBySlug.get(p.slug)!.definition,
                      }}
                    />
                  ) : (
                    <LinkButton href={`/account/enquiries/new?product=${p.slug}`} size="sm">
                      Add to cart
                    </LinkButton>
                  )}
                  <Link
                    href={`/products/${p.slug}`}
                    className="text-sm text-graphite hover:text-ink"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-10 grid stagger gap-5 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Payment</h2>
          {pay?.account_number ? (
            <p className="mt-2 text-sm text-graphite">
              After you accept a quotation, pay by{" "}
              <span className="text-ink">{pay.bank_name ?? "transfer"}</span> to{" "}
              <span className="font-mono text-ink">{pay.account_number}</span>
              {pay.account_title && <> ({pay.account_title})</>}, then upload the receipt on your
              order page. We confirm it and start production.
            </p>
          ) : (
            <p className="mt-2 text-sm text-graphite">
              Payment details appear on your order once you accept a quotation.
            </p>
          )}
        </Card>
        <Card>
          <h2 className="font-semibold">Delivery addresses</h2>
          <p className="mt-2 text-sm text-graphite">
            Save the addresses we deliver to, so you can pick one when you order.
          </p>
          <Link
            href="/account/addresses"
            className="mt-4 inline-block text-sm text-copper hover:underline"
          >
            Manage addresses →
          </Link>
        </Card>
      </div>
    </>
  );
}
