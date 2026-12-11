import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { setProductActive } from "@/features/catalogue/actions";
import { ProductForm } from "@/features/catalogue/components/admin-forms";
import { ImageManager } from "@/features/catalogue/components/image-manager";
import { requireAdmin } from "@/lib/auth/session";
import { publicEnv } from "@/lib/env/public";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Product" };

export default function ProductPage(props: PageProps<"/admin/catalogue/products/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail {...props} />
    </Suspense>
  );
}

async function Detail({ params, searchParams }: PageProps<"/admin/catalogue/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { created } = await searchParams;
  const supabase = await createClient();
  const [{ data: p }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("service_categories").select("id, name, is_active").order("sort_order"),
  ]);
  if (!p) notFound();
  const category = categories?.find((c) => c.id === p.category_id);
  const questions = Array.isArray(p.enquiry_form) ? p.enquiry_form.length : 0;
  const imageBase = `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalogue/`;

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/catalogue" className="text-graphite hover:text-ink">
          ← Catalogue
        </Link>
      </p>
      <PageTitle
        title={p.name}
        intro={category?.name}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={p.is_active ? "ok" : "neutral"}>
              {p.is_active ? "Shown on website" : "Hidden"}
            </Badge>
            {p.is_active && category?.is_active && (
              <Link
                href={`/products/${p.slug}`}
                target="_blank"
                className="text-sm text-copper hover:underline"
              >
                View on website ↗
              </Link>
            )}
            <form action={setProductActive}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="active" value={p.is_active ? "false" : "true"} />
              <button className="rounded-full border border-rule px-3 py-1.5 text-sm hover:border-ink">
                {p.is_active ? "Hide from website" : "Show on website"}
              </button>
            </form>
          </div>
        }
      />
      {created === "1" && (
        <Notice tone="ok" className="mb-6" title="Product created.">
          Add pictures and questions, then choose &ldquo;Show on website&rdquo; when it is ready.
        </Notice>
      )}
      {p.is_active && category && !category.is_active && (
        <Notice tone="warn" className="mb-6">
          The service &ldquo;{category.name}&rdquo; is hidden, so this product is not on the website
          yet.
        </Notice>
      )}
      <div className="space-y-6">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Questions for customers</h2>
              <p className="text-sm text-graphite">
                {questions
                  ? `${questions} question${questions === 1 ? "" : "s"} on the enquiry form.`
                  : "No questions yet: customers can only describe what they need in their own words."}
              </p>
            </div>
            <Link
              href={`/admin/catalogue/products/${p.id}/form`}
              className="rounded-full bg-copper px-4 py-2 text-sm font-medium text-on-copper hover:bg-copper-dark"
            >
              Edit questions
            </Link>
          </div>
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Pictures</h2>
          <ImageManager
            productId={p.id}
            images={p.image_paths.map((path) => ({
              path,
              url: imageBase + path.split("/").map(encodeURIComponent).join("/"),
            }))}
          />
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Details</h2>
          <ProductForm
            categories={categories ?? []}
            initial={{
              id: p.id,
              categoryId: p.category_id,
              name: p.name,
              slug: p.slug,
              summary: p.summary ?? "",
              description: p.description ?? "",
              sortOrder: String(p.sort_order),
              requiresArtwork: p.requires_artwork,
            }}
          />
        </Card>
      </div>
    </>
  );
}
