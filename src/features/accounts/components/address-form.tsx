"use client";

import { useActionState } from "react";

import { Field, Input } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { IDLE } from "@/lib/action";

import { saveAddress } from "../actions";

export type AddressValues = {
  id?: string;
  label?: string | null;
  recipient_name?: string;
  phone?: string | null;
  line1?: string;
  line2?: string | null;
  city?: string;
  region?: string | null;
  postal_code?: string | null;
  country?: string;
  is_default?: boolean;
};

const FIELDS: [string, keyof AddressValues, string, boolean, string?][] = [
  ["label", "label", "Label", true, "e.g. Office, Warehouse"],
  ["recipientName", "recipient_name", "Recipient name", false],
  ["phone", "phone", "Recipient phone", true],
  ["line1", "line1", "Street address", false],
  ["line2", "line2", "Area / building", true],
  ["city", "city", "City", false],
  ["region", "region", "Province", true],
  ["postalCode", "postal_code", "Postal code", true],
  ["country", "country", "Country", false],
];

export function AddressForm({ initial }: { initial?: AddressValues }) {
  const [state, action] = useActionState(saveAddress, IDLE);
  const prefix = initial?.id ? `a-${initial.id.slice(0, 8)}-` : "new-";
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <FormMessage state={state} className="sm:col-span-2" />
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      {FIELDS.map(([name, column, label, optional, placeholder]) => (
        <Field
          key={name}
          label={label}
          htmlFor={prefix + name}
          optional={optional}
          error={state.fieldErrors?.[name]}
        >
          <Input
            id={prefix + name}
            name={name}
            placeholder={placeholder}
            defaultValue={
              state.values?.[name] ??
              String(initial?.[column] ?? (name === "country" ? "Pakistan" : ""))
            }
            {...errorProps(state, name)}
          />
        </Field>
      ))}
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          name="isDefault"
          defaultChecked={initial?.is_default}
          className="size-4 accent-copper"
        />
        Use as the default delivery address
      </label>
      <div className="sm:col-span-2">
        <SubmitButton pendingText="Saving…">
          {initial?.id ? "Save changes" : "Add address"}
        </SubmitButton>
      </div>
    </form>
  );
}
