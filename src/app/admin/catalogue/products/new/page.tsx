import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { ProductForm } from "@/features/catalogue/components/admin-forms";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage({
  searchParams,
}: PageProps<"/admin/catalogue/products/new">) {
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/catalogue" className="text-graphite hover:text-ink">
          ← Catalogue
        </Link>
      </p>
      <PageTitle title="New product" intro="Pictures and questions are added on the next page." />
      <Suspense fallback={<Loading />}>
        <NewProduct searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewProduct({
  searchParams,
}: {
  searchParams: PageProps<"/admin/catalogue/products/new">["searchParams"];
}) {
  await requireAdmin();
  const { category } = await searchParams;
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("service_categories")
    .select("id, name")
    .order("sort_order");
  return (
    <Card className="max-w-3xl">
      <ProductForm
        categories={categories ?? []}
        initial={{
          categoryId: typeof category === "string" ? category : "",
          name: "",
          slug: "",
          summary: "",
          description: "",
          sortOrder: "0",
          requiresArtwork: true,
        }}
      />
    </Card>
  );
}
