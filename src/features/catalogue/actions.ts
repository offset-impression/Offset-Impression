"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { formValues, invalid, type ActionState } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/session";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

import { describeDefinitionError, formDefinitionSchema } from "./form-definition";
import { MAX_IMAGES, categorySchema, productSchema } from "./schemas";

/**
 * The public pages read a cached catalogue. Mark it out of date: the next visit starts a refresh
 * in the background, so the website shows the change within a moment.
 * Not updateTag: an instantly expired cache counts as request data when Next.js rebuilds the
 * service and product pages, and those pages then failed with a server error.
 */
function refresh(productId?: string) {
  revalidateTag("catalogue", "max");
  revalidatePath("/admin/catalogue");
  if (productId) revalidatePath(`/admin/catalogue/products/${productId}`);
}

function slugTaken(error: { code?: string; message?: string } | null) {
  return error?.code === "23505" && /slug/.test(error.message ?? "");
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function saveCategory(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const values = formValues(formData, ["name", "slug", "description", "sortOrder"]);
  const parsed = categorySchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const row = {
    name: d.name,
    slug: d.slug,
    description: d.description || null,
    sort_order: d.sortOrder,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("service_categories").update(row).eq("id", id)
    : await supabase.from("service_categories").insert({ ...row, is_active: false });
  if (slugTaken(error)) {
    return {
      ok: false,
      fieldErrors: { slug: "Another service already uses this web address." },
      values,
    };
  }
  if (error) return { ok: false, message: friendlyError(error), values };
  refresh();
  if (id) revalidatePath(`/admin/catalogue/categories/${id}`);
  return {
    ok: true,
    message: id
      ? "Saved."
      : `"${d.name}" added. It stays hidden from the website until you show it.`,
  };
}

export async function setCategoryActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const supabase = await createClient();
  await supabase
    .from("service_categories")
    .update({ is_active: formData.get("active") === "true" })
    .eq("id", id);
  refresh();
  revalidatePath(`/admin/catalogue/categories/${id}`);
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export async function saveProduct(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const values = formValues(formData, [
    "categoryId",
    "name",
    "slug",
    "summary",
    "description",
    "sortOrder",
  ]);
  const parsed = productSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const row = {
    category_id: d.categoryId,
    name: d.name,
    slug: d.slug,
    summary: d.summary || null,
    description: d.description || null,
    sort_order: d.sortOrder,
    requires_artwork: formData.get("requiresArtwork") === "on",
  };

  const supabase = await createClient();
  if (id) {
    const { error } = await supabase.from("products").update(row).eq("id", id);
    if (slugTaken(error)) {
      return {
        ok: false,
        fieldErrors: { slug: "Another product already uses this web address." },
        values,
      };
    }
    if (error) return { ok: false, message: friendlyError(error), values };
    refresh(id);
    return { ok: true, message: "Saved." };
  }

  const { data, error } = await supabase
    .from("products")
    .insert({ ...row, is_active: false })
    .select("id")
    .single();
  if (slugTaken(error)) {
    return {
      ok: false,
      fieldErrors: { slug: "Another product already uses this web address." },
      values,
    };
  }
  if (error || !data) return { ok: false, message: friendlyError(error), values };
  refresh();
  redirect(`/admin/catalogue/products/${data.id}?created=1`);
}

export async function setProductActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const supabase = await createClient();
  await supabase
    .from("products")
    .update({ is_active: formData.get("active") === "true" })
    .eq("id", id);
  refresh(id);
}

/**
 * Records images that the admin's browser has just uploaded to the catalogue bucket
 * (storage RLS lets only admins upload there). The database checks each path is in
 * the product's own folder.
 */
export async function addProductImages(productId: string, paths: string[]) {
  await requireAdmin();
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("image_paths")
    .eq("id", productId)
    .single();
  if (!product) return { ok: false, message: "Product not found." };
  const next = [...product.image_paths, ...paths.filter((p) => p.startsWith(`${productId}/`))];
  if (next.length > MAX_IMAGES) {
    await supabase.storage.from("catalogue").remove(paths);
    return { ok: false, message: `A product can have at most ${MAX_IMAGES} pictures.` };
  }
  const { error } = await supabase
    .from("products")
    .update({ image_paths: next })
    .eq("id", productId);
  if (error) {
    await supabase.storage.from("catalogue").remove(paths);
    return { ok: false, message: friendlyError(error) };
  }
  refresh(productId);
  return { ok: true };
}

/** Image actions from the image list: make first (main picture) or remove. */
export async function changeProductImage(formData: FormData) {
  await requireAdmin();
  const productId = String(formData.get("productId"));
  const path = String(formData.get("path"));
  const op = String(formData.get("op"));
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("image_paths")
    .eq("id", productId)
    .single();
  if (!product || !product.image_paths.includes(path)) return;
  const others = product.image_paths.filter((p) => p !== path);
  const next = op === "main" ? [path, ...others] : others;
  const { error } = await supabase
    .from("products")
    .update({ image_paths: next })
    .eq("id", productId);
  if (!error && op === "remove") await supabase.storage.from("catalogue").remove([path]);
  refresh(productId);
}

// ---------------------------------------------------------------------------
// Enquiry form builder
// ---------------------------------------------------------------------------

export async function saveEnquiryForm(productId: string, definition: unknown) {
  await requireAdmin();
  const parsed = formDefinitionSchema.safeParse(definition);
  if (!parsed.success) return { ok: false, message: describeDefinitionError(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .update({ enquiry_form: parsed.data })
    .eq("id", productId)
    .select("id");
  if (error) return { ok: false, message: friendlyError(error) };
  if (!data?.length) return { ok: false, message: "Product not found." };
  refresh(productId);
  revalidatePath(`/admin/catalogue/products/${productId}/form`);
  return { ok: true, message: "Form saved. New enquiries use it straight away." };
}
