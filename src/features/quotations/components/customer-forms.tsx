"use client";

import { useActionState } from "react";

import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/action";

import { acceptQuotation, declineQuotation } from "../actions";

const IDLE: ActionState = {};

export function AcceptForm({
  id,
  addresses,
  defaultAddressId,
  total,
}: {
  id: string;
  addresses: { id: string; label: string }[];
  defaultAddressId: string;
  total: string;
}) {
  const [state, action] = useActionState(acceptQuotation, IDLE);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <Field
        label="Deliver to"
        htmlFor="accept-address"
        optional
        hint={addresses.length ? undefined : "You can add an address later."}
      >
        <Select id="accept-address" name="addressId" defaultValue={defaultAddressId}>
          <option value="">Decide later</option>
          {addresses.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Your purchase order (PO) reference"
        htmlFor="accept-po"
        optional
        error={e.poReference}
      >
        <Input
          id="accept-po"
          name="poReference"
          maxLength={100}
          aria-invalid={Boolean(e.poReference) || undefined}
          aria-describedby={e.poReference ? "accept-po-error" : undefined}
        />
      </Field>
      <div>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="agree"
            className="mt-1"
            aria-describedby={e.agree ? "accept-agree-error" : undefined}
          />
          <span>
            I accept this quotation ({total}), its terms, and that work starts only after the
            artwork is approved and any deposit is received.
          </span>
        </label>
        {e.agree && (
          <p id="accept-agree-error" role="alert" className="mt-1 text-sm text-danger">
            {e.agree}
          </p>
        )}
      </div>
      <SubmitButton pendingText="Accepting…">Accept quotation</SubmitButton>
    </form>
  );
}

export function DeclineForm({ id }: { id: string }) {
  const [state, action] = useActionState(declineQuotation, IDLE);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <Field
        label="Reason (helps us improve)"
        htmlFor="decline-reason"
        optional
        error={state.fieldErrors?.reason}
      >
        <Textarea id="decline-reason" name="reason" maxLength={2000} className="min-h-16" />
      </Field>
      <SubmitButton size="sm" variant="secondary" pendingText="Declining…">
        Decline quotation
      </SubmitButton>
    </form>
  );
}
