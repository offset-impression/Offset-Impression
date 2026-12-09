import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Loading, PageTitle } from "@/components/app/shell";
import { Notice } from "@/components/ui/notice";
import { FormBuilder } from "@/features/catalogue/components/form-builder";
import { formDefinitionSchema } from "@/features/catalogue/form-definition";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Enquiry questions" };

export default function FormBuilderPage({
  params,
}: PageProps<"/admin/catalogue/products/[id]/form">) {
  return (
    <Suspense fallback={<Loading />}>
      <Builder params={params} />
    </Suspense>
  );
}

async function Builder({
  params,
}: {
  params: PageProps<"/admin/catalogue/products/[id]/form">["params"];
}) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("products")
    .select("id, name, enquiry_form")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();
  const parsed = formDefinitionSchema.safeParse(p.enquiry_form);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href={`/admin/catalogue/products/${p.id}`} className="text-graphite hover:text-ink">
          ← {p.name}
        </Link>
      </p>
      <PageTitle
        title="Enquiry questions"
        intro="What customers are asked when they request a quote for this product. Ask only what you need to price the job."
      />
      {parsed.success ? (
        <FormBuilder productId={p.id} initial={parsed.data} />
      ) : (
        <Notice tone="danger">
          This product&rsquo;s saved form could not be read. Please contact support.
        </Notice>
      )}
    </>
  );
}
