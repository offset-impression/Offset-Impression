import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { Notice } from "@/components/ui/notice";
import { formDefinitionSchema } from "@/features/catalogue/form-definition";
import { EnquiryForm } from "@/features/enquiries/components/enquiry-form";
import { requireAccount } from "@/lib/auth/session";
import { stockImage } from "@/features/catalogue/stock-images";
import { publicEnv } from "@/lib/env/public";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New enquiry" };

export default function NewEnquiryPage({ searchParams }: PageProps<"/account/enquiries/new">) {
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/account/enquiries" className="text-graphite hover:text-ink">
          ← Enquiries
        </Link>
      </p>
      <Suspense fallback={<Loading />}>
        <NewEnquiry searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const clean = (name: string) => name.replace(/^\[DEV SAMPLE\]\s*/, "");

async function NewEnquiry({
  searchParams,
}: {
  searchParams: PageProps<"/account/enquiries/new">["searchParams"];
}) {
  const { product: slug, type } = await searchParams;
  const viewer = await requireAccount("/account/enquiries/new");
  const supabase = await createClient();
  const { data: addressRows } = await supabase
    .from("addresses")
    .select("id, label, recipient_name, city, is_default")
    .eq("account_id", viewer.account!.id)
    .order("is_default", { ascending: false });
  const addresses = (addressRows ?? []).map((a) => ({
    id: a.id,
    label: [a.label || a.recipient_name, a.city].filter(Boolean).join(", "),
  }));

  if (type === "custom") {
    return (
      <>
        <PageTitle
          title="Custom request"
          intro="For anything not listed on our website, or a job that mixes several products. Describe it and we will reply with a quotation."
        />
        <Card className="max-w-3xl">
          <EnquiryForm mode="custom" addresses={addresses} />
        </Card>
      </>
    );
  }

  if (typeof slug === "string") {
    const { data: p } = await supabase
      .from("products")
      .select(
        "id, slug, name, summary, image_paths, enquiry_form, requires_artwork, is_active, service_categories(is_active)",
      )
      .eq("slug", slug)
      .maybeSingle();
    const definition = formDefinitionSchema.safeParse(p?.enquiry_form ?? []);
    if (!p || !p.is_active || !p.service_categories?.is_active || !definition.success) {
      return (
        <Notice tone="warn" title="This product is not available.">
          Choose another product below or send a{" "}
          <Link href="/account/enquiries/new?type=custom" className="underline">
            custom request
          </Link>
          .
        </Notice>
      );
    }
    return (
      <>
        <PageTitle title={`Enquiry: ${clean(p.name)}`} intro={p.summary ?? undefined} />
        <Card className="max-w-3xl">
          <EnquiryForm
            mode="product"
            addresses={addresses}
            accountId={viewer.account!.id}
            product={{
              id: p.id,
              slug: p.slug,
              image: p.image_paths[0]
                ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalogue/${p.image_paths[0]}`
                : stockImage(p.slug),
              name: clean(p.name),
              definition: definition.data,
              requiresArtwork: p.requires_artwork,
            }}
          />
        </Card>
      </>
    );
  }

  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase
      .from("service_categories")
      .select("id, name")
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("products")
      .select("slug, name, category_id")
      .eq("is_active", true)
      .order("sort_order"),
  ]);
  return (
    <>
      <PageTitle
        title="New enquiry"
        intro="Choose what you need. Each product asks only the questions we need to price it."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {(categories ?? []).map((c) => {
          const items = (products ?? []).filter((p) => p.category_id === c.id);
          if (!items.length) return null;
          return (
            <Card key={c.id}>
              <h2 className="mb-3 font-semibold">{c.name}</h2>
              <ul className="space-y-2">
                {items.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/account/enquiries/new?product=${p.slug}`}
                      className="text-copper hover:underline"
                    >
                      {clean(p.name)}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
        <Card>
          <h2 className="mb-2 font-semibold">Something else</h2>
          <p className="mb-3 text-sm text-graphite">Not listed, or a mix of products?</p>
          <Link href="/account/enquiries/new?type=custom" className="text-copper hover:underline">
            Send a custom request →
          </Link>
        </Card>
      </div>
    </>
  );
}
