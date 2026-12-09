"use client";

import { useActionState, useEffect, useState } from "react";

import { Field, Input } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/action";
import { IDLE } from "@/lib/action";
import { cn } from "@/lib/utils";

type AccountValues = {
  accountType?: "individual" | "business";
  displayName?: string;
  legalName?: string | null;
  taxRegistrationNo?: string | null;
  billingEmail?: string | null;
  phone?: string | null;
};

/** Create (onboarding) or edit customer account details. */
export function AccountForm({
  action,
  initial,
  fixedType,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: AccountValues;
  /** When editing, the type cannot change. */
  fixedType?: "individual" | "business";
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, IDLE);
  useEffect(() => {
    if (state.reloadTo) window.location.assign(state.reloadTo);
  }, [state.reloadTo]);
  const [type, setType] = useState<"individual" | "business" | undefined>(
    fixedType ?? initial?.accountType,
  );
  const v = (key: keyof AccountValues) => state.values?.[key] ?? String(initial?.[key] ?? "");
  const e = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <FormMessage state={state} />
      {fixedType ? (
        <input type="hidden" name="accountType" value={fixedType} />
      ) : (
        <fieldset>
          <legend className="text-sm font-medium">Who are you ordering for?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(
              [
                ["individual", "Myself", "A personal account in your name."],
                ["business", "A business", "Colleagues can be added to the account later."],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer flex-col rounded-md border bg-card p-5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-copper",
                  type === value
                    ? "border-copper bg-copper-soft/40"
                    : "border-rule hover:border-graphite/50",
                )}
              >
                <input
                  type="radio"
                  name="accountType"
                  value={value}
                  className="sr-only"
                  checked={type === value}
                  onChange={() => setType(value)}
                />
                <span className="font-semibold">{label}</span>
                <span className="mt-1 text-sm text-graphite">{hint}</span>
              </label>
            ))}
          </div>
          {e.accountType && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {e.accountType}
            </p>
          )}
        </fieldset>
      )}

      {type && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label={type === "business" ? "Business name" : "Name on the account"}
            htmlFor="displayName"
            error={e.displayName}
            className="sm:col-span-2"
          >
            <Input
              id="displayName"
              name="displayName"
              defaultValue={v("displayName")}
              {...errorProps(state, "displayName")}
            />
          </Field>
          {type === "business" && (
            <>
              <Field
                label="Registered (legal) name"
                htmlFor="legalName"
                optional
                error={e.legalName}
              >
                <Input id="legalName" name="legalName" defaultValue={v("legalName")} />
              </Field>
              <Field
                label="NTN / tax registration number"
                htmlFor="taxRegistrationNo"
                optional
                error={e.taxRegistrationNo}
              >
                <Input
                  id="taxRegistrationNo"
                  name="taxRegistrationNo"
                  defaultValue={v("taxRegistrationNo")}
                />
              </Field>
            </>
          )}
          <Field label="Email for invoices" htmlFor="billingEmail" optional error={e.billingEmail}>
            <Input
              id="billingEmail"
              name="billingEmail"
              type="email"
              defaultValue={v("billingEmail")}
              {...errorProps(state, "billingEmail")}
            />
          </Field>
          <Field label="Account phone" htmlFor="phone" optional error={e.phone}>
            <Input
              id="phone"
              name="phone"
              type="tel"
              defaultValue={v("phone")}
              {...errorProps(state, "phone")}
            />
          </Field>
        </div>
      )}
      <SubmitButton pendingText="Saving…" disabled={!type}>
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
