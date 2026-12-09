import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Card, EmptyState, Loading, PageTitle } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { CategoryForm } from "@/features/catalogue/components/admin-forms";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Catalogue" };

export default function CataloguePage() {
  return (
    <>
      <PageTitle
        title="Catalogue"
        intro="Services and products shown on the website, and the questions customers answer when they ask for a quote. New items stay hidden until you show them."
      />
      <Suspense fallback={<Loading />}>
        <Catalogue />
      </Suspense>
    </>
  );
}

async function Catalogue() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase
      .from("service_categories")
      .select("id, name, slug, is_active")
      .order("sort_order")
      .order("name"),
    supabase
      .from("products")
      .select("id, category_id, name, slug, is_active, enquiry_form, image_paths")
      .order("sort_order")
      .order("name"),
  ]);

  return (
    <div className="space-y-6">
      {(categories ?? []).map((c) => {
        const items = (products ?? []).filter((p) => p.category_id === c.id);
        return (
          <Card key={c.id}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-semibold">
                <Link href={`/admin/catalogue/categories/${c.id}`} className="hover:text-copper">
                  {c.name}
                </Link>
                <Badge tone={c.is_active ? "ok" : "neutral"}>
                  {c.is_active ? "Shown" : "Hidden"}
                </Badge>
              </h2>
              <Link
                href={`/admin/catalogue/products/new?category=${c.id}`}
                className="rounded-full border border-rule px-3 py-1.5 text-sm hover:border-ink"
              >
                + Add product
              </Link>
            </div>
            {items.length ? (
              <ul className="divide-y divide-rule border-t border-rule">
                {items.map((p) => {
                  const questions = Array.isArray(p.enquiry_form) ? p.enquiry_form.length : 0;
                  return (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <Link
                        href={`/admin/catalogue/products/${p.id}`}
                        className="text-copper hover:underline"
                      >
                        {p.name}
                      </Link>
                      <span className="flex flex-wrap items-center gap-2 text-xs text-graphite">
                        {questions} question{questions === 1 ? "" : "s"} · {p.image_paths.length}{" "}
                        picture
                        {p.image_paths.length === 1 ? "" : "s"}
                        <Badge tone={p.is_active ? "ok" : "neutral"}>
                          {p.is_active ? "Shown" : "Hidden"}
                        </Badge>
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-graphite">No products yet.</p>
            )}
          </Card>
        );
      })}
      {!categories?.length && <EmptyState>No services yet.</EmptyState>}
      <Card>
        <h2 className="mb-4 font-semibold">Add a service</h2>
        <CategoryForm />
      </Card>
    </div>
  );
}
