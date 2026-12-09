import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { setCategoryActive } from "@/features/catalogue/actions";
import { CategoryForm } from "@/features/catalogue/components/admin-forms";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Service" };

export default function CategoryPage({ params }: PageProps<"/admin/catalogue/categories/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({
  params,
}: {
  params: PageProps<"/admin/catalogue/categories/[id]">["params"];
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("service_categories")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!c) notFound();
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/catalogue" className="text-graphite hover:text-ink">
          ← Catalogue
        </Link>
      </p>
      <PageTitle
        title={c.name}
        actions={
          <div className="flex items-center gap-3">
            <Badge tone={c.is_active ? "ok" : "neutral"}>
              {c.is_active ? "Shown on website" : "Hidden"}
            </Badge>
            <form action={setCategoryActive}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="active" value={c.is_active ? "false" : "true"} />
              <button className="rounded-full border border-rule px-3 py-1.5 text-sm hover:border-ink">
                {c.is_active ? "Hide from website" : "Show on website"}
              </button>
            </form>
          </div>
        }
      />
      <Card className="max-w-3xl">
        <CategoryForm
          initial={{
            id: c.id,
            name: c.name,
            slug: c.slug,
            description: c.description ?? "",
            sortOrder: String(c.sort_order),
          }}
        />
      </Card>
      <p className="mt-4 max-w-3xl text-xs text-graphite">
        Hiding a service also hides all of its products. Changing the web address breaks links
        people have saved.
      </p>
    </>
  );
}
