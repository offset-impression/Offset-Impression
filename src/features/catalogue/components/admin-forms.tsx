"use client";

import { useActionState, useRef, useState } from "react";

import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { IDLE } from "@/lib/action";

import { saveCategory, saveProduct } from "../actions";
import { slugify } from "../schemas";

/** Web address box that follows the name until the admin edits it (new items only). */
function useSlug(initialSlug: string, isNew: boolean) {
  const [slug, setSlug] = useState(initialSlug);
  const touched = useRef(!isNew);
  return {
    slug,
    fromName: (name: string) => {
      if (!touched.current) setSlug(slugify(name));
    },
    edit: (value: string) => {
      touched.current = true;
      setSlug(value);
    },
  };
}

export type CategoryValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: string;
};

export function CategoryForm({ initial }: { initial?: CategoryValues }) {
  const [state, action] = useActionState(saveCategory, IDLE);
  const v = (k: keyof CategoryValues) => state.values?.[k] ?? initial?.[k] ?? "";
  const s = useSlug(v("slug"), !initial?.id);
  const p = initial?.id ? "cat" : "newcat";
  return (
    <form
      action={action}
      className="grid gap-5 sm:grid-cols-2"
      noValidate
      key={state.ok && !initial?.id ? state.message : "f"}
    >
      <FormMessage state={state} className="sm:col-span-2" />
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Name" htmlFor={`${p}-name`} error={state.fieldErrors?.name}>
        <Input
          id={`${p}-name`}
          name="name"
          defaultValue={v("name")}
          onChange={(e) => s.fromName(e.target.value)}
          {...errorProps(state, "name")}
        />
      </Field>
      <Field
        label="Web address"
        htmlFor={`${p}-slug`}
        error={state.fieldErrors?.slug}
        hint={`/services/${s.slug || "…"}`}
      >
        <Input
          id={`${p}-slug`}
          name="slug"
          value={s.slug}
          onChange={(e) => s.edit(e.target.value)}
          {...errorProps(state, "slug")}
        />
      </Field>
      <Field
        label="Description"
        htmlFor={`${p}-description`}
        optional
        error={state.fieldErrors?.description}
        className="sm:col-span-2"
      >
        <Textarea id={`${p}-description`} name="description" defaultValue={v("description")} />
      </Field>
      <Field
        label="Position in lists"
        htmlFor={`${p}-sort`}
        error={state.fieldErrors?.sortOrder}
        hint="Lower numbers come first."
      >
        <Input
          id={`${p}-sort`}
          name="sortOrder"
          type="number"
          min={0}
          defaultValue={v("sortOrder") || "0"}
        />
      </Field>
      <div className="self-end sm:col-span-2">
        <SubmitButton pendingText="Saving…">
          {initial?.id ? "Save service" : "Add service"}
        </SubmitButton>
      </div>
    </form>
  );
}

export type ProductValues = {
  id?: string;
  categoryId: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  sortOrder: string;
  requiresArtwork: boolean;
};

export function ProductForm({
  initial,
  categories,
}: {
  initial: ProductValues;
  categories: { id: string; name: string }[];
}) {
  const [state, action] = useActionState(saveProduct, IDLE);
  const v = (k: Exclude<keyof ProductValues, "requiresArtwork">) =>
    state.values?.[k] ?? initial[k] ?? "";
  const s = useSlug(v("slug"), !initial.id);
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <FormMessage state={state} className="sm:col-span-2" />
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Name" htmlFor="p-name" error={state.fieldErrors?.name}>
        <Input
          id="p-name"
          name="name"
          defaultValue={v("name")}
          onChange={(e) => s.fromName(e.target.value)}
          {...errorProps(state, "name")}
        />
      </Field>
      <Field label="Service" htmlFor="p-category" error={state.fieldErrors?.categoryId}>
        <Select
          id="p-category"
          name="categoryId"
          defaultValue={v("categoryId")}
          {...errorProps(state, "categoryId")}
        >
          <option value="">Choose…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Web address"
        htmlFor="p-slug"
        error={state.fieldErrors?.slug}
        hint={`/products/${s.slug || "…"}`}
      >
        <Input
          id="p-slug"
          name="slug"
          value={s.slug}
          onChange={(e) => s.edit(e.target.value)}
          {...errorProps(state, "slug")}
        />
      </Field>
      <Field
        label="Position in lists"
        htmlFor="p-sort"
        error={state.fieldErrors?.sortOrder}
        hint="Lower numbers come first."
      >
        <Input
          id="p-sort"
          name="sortOrder"
          type="number"
          min={0}
          defaultValue={v("sortOrder") || "0"}
        />
      </Field>
      <Field
        label="Short summary"
        htmlFor="p-summary"
        optional
        error={state.fieldErrors?.summary}
        hint="One or two sentences for product cards."
        className="sm:col-span-2"
      >
        <Textarea id="p-summary" name="summary" defaultValue={v("summary")} className="min-h-20" />
      </Field>
      <Field
        label="Full description"
        htmlFor="p-description"
        optional
        error={state.fieldErrors?.description}
        hint="Only facts the business has confirmed: sizes, materials, finishes, minimums."
        className="sm:col-span-2"
      >
        <Textarea
          id="p-description"
          name="description"
          defaultValue={v("description")}
          className="min-h-48"
        />
      </Field>
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input
          type="checkbox"
          name="requiresArtwork"
          defaultChecked={initial.requiresArtwork}
          className="mt-0.5 size-4 accent-copper"
        />
        <span>
          <span className="font-medium">Customers send artwork for this product</span>
          <span className="block text-graphite">
            Shows the file upload on enquiries and asks for proof approval before production.
          </span>
        </span>
      </label>
      <div className="sm:col-span-2">
        <SubmitButton pendingText="Saving…">
          {initial.id ? "Save product" : "Create product"}
        </SubmitButton>
      </div>
    </form>
  );
}
