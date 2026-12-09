"use client";

import { startTransition, useActionState, useState, useTransition } from "react";

import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/action";
import { createClient } from "@/lib/supabase/client";

import {
  authorizePayment,
  prepareProof,
  rejectPayment,
  reportPayment,
  revokeAuthorization,
  savePaymentSettings,
} from "../actions";
import { METHOD_LABEL, PROOF_ACCEPT, checkProofFile } from "../schemas";

const IDLE: ActionState = {};

function wire(state: ActionState, prefix: string, name: string) {
  const error = state.fieldErrors?.[name];
  return {
    id: `${prefix}-${name}`,
    name,
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": error ? `${prefix}-${name}-error` : undefined,
  };
}

/**
 * Customer: report a payment with an optional receipt (checked by our team before it counts).
 * Admin (staff=true): record a payment already received; it counts straight away.
 */
export function PaymentForm({
  orderId,
  methods,
  staff = false,
  suggested,
}: {
  orderId: string;
  methods: readonly string[];
  staff?: boolean;
  suggested?: string;
}) {
  const [state, action] = useActionState(reportPayment, IDLE);
  const [pending, start] = useTransition();
  const [fileError, setFileError] = useState<string>();
  const p = staff ? "rec" : "pay";
  const e = state.fieldErrors ?? {};
  const v = (k: string) => (state.ok ? "" : (state.values?.[k] ?? ""));

  return (
    <form
      key={state.ok ? state.message : "pay"}
      className="space-y-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        const form = ev.currentTarget;
        const data = new FormData(form);
        const file = data.get("proof");
        data.delete("proof");
        start(async () => {
          setFileError(undefined);
          if (file instanceof File && file.size > 0) {
            const problem = checkProofFile(file);
            if (problem) return setFileError(problem);
            const prepared = await prepareProof(orderId, { name: file.name, size: file.size });
            if (!prepared.ok) return setFileError(prepared.message);
            const { error } = await createClient()
              .storage.from("payment-proofs")
              .upload(prepared.path, file, { upsert: false, contentType: file.type || undefined });
            if (error) return setFileError("The receipt did not upload. Please try again.");
            data.set("proofPath", prepared.path);
          }
          // Still inside an action context after the awaits above.
          startTransition(() => action(data));
        });
      }}
    >
      <input type="hidden" name="orderId" value={orderId} />
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount paid" htmlFor={`${p}-amount`} error={e.amount}>
          <Input
            {...wire(state, p, "amount")}
            inputMode="decimal"
            defaultValue={v("amount") || suggested}
          />
        </Field>
        <Field label="How" htmlFor={`${p}-method`} error={e.method}>
          <Select {...wire(state, p, "method")} defaultValue={v("method") || methods[0]}>
            {methods.map((m) => (
              <option key={m} value={m}>
                {METHOD_LABEL[m]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Transaction or cheque reference"
          htmlFor={`${p}-reference`}
          error={e.reference}
          optional
        >
          <Input {...wire(state, p, "reference")} defaultValue={v("reference")} maxLength={120} />
        </Field>
        <Field label="Date paid" htmlFor={`${p}-paidOn`} error={e.paidOn} optional>
          <Input {...wire(state, p, "paidOn")} type="date" defaultValue={v("paidOn")} />
        </Field>
      </div>
      <Field
        label={staff ? "Receipt or slip" : "Receipt or screenshot"}
        htmlFor={`${p}-proof`}
        optional
        error={fileError}
        hint="PDF or photo, up to 10 MB."
      >
        <Input id={`${p}-proof`} name="proof" type="file" accept={PROOF_ACCEPT} />
      </Field>
      <Field
        label={staff ? "Note" : "Note for our team"}
        htmlFor={`${p}-note`}
        error={e.note}
        optional
      >
        <Textarea
          {...wire(state, p, "note")}
          defaultValue={v("note")}
          maxLength={2000}
          className="min-h-16"
        />
      </Field>
      <SubmitButton size="sm" pendingText="Sending…" disabled={pending}>
        {pending ? "Sending…" : staff ? "Record payment received" : "Report payment"}
      </SubmitButton>
      {!staff && (
        <p className="text-xs text-graphite">
          A receipt helps us find your payment. The payment counts once our team has confirmed it in
          our bank account.
        </p>
      )}
    </form>
  );
}

export function RejectForm({ orderId, paymentId }: { orderId: string; paymentId: string }) {
  const [state, action] = useActionState(rejectPayment, IDLE);
  const [open, setOpen] = useState(false);
  if (state.ok) return <FormMessage state={state} />;
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm text-danger hover:underline"
      >
        Not received…
      </button>
    );
  const p = `rej-${paymentId.slice(0, 8)}`;
  return (
    <form action={action} className="w-full space-y-2">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="paymentId" value={paymentId} />
      <FormMessage state={state} />
      <Field
        label="Reason (the customer sees this)"
        htmlFor={`${p}-reason`}
        error={state.fieldErrors?.reason}
      >
        <Textarea {...wire(state, p, "reason")} maxLength={2000} className="min-h-16" />
      </Field>
      <SubmitButton size="sm" variant="secondary" pendingText="Saving…">
        Mark as not received
      </SubmitButton>
    </form>
  );
}

export function AuthorizeForm({ orderId, creditTerms }: { orderId: string; creditTerms: boolean }) {
  const [state, action] = useActionState(authorizePayment, IDLE);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <FormMessage state={state} />
      <Field label="Based on" htmlFor="auth-basis">
        <Select id="auth-basis" name="basis" defaultValue="deposit_received">
          <option value="deposit_received">Deposit received</option>
          <option value="paid_in_full">Paid in full</option>
          {creditTerms && <option value="credit_terms">Credit terms</option>}
        </Select>
      </Field>
      <Field
        label="Note (staff only)"
        htmlFor="auth-note"
        optional
        hint="Required for credit terms."
      >
        <Textarea id="auth-note" name="note" maxLength={2000} className="min-h-16" />
      </Field>
      <SubmitButton size="sm" pendingText="Confirming…">
        Confirm payment for production
      </SubmitButton>
    </form>
  );
}

export function RevokeForm({ orderId }: { orderId: string }) {
  const [state, action] = useActionState(revokeAuthorization, IDLE);
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm text-danger hover:underline"
      >
        Withdraw payment confirmation…
      </button>
    );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <FormMessage state={state} />
      <Field
        label="Reason (the customer sees this)"
        htmlFor="revoke-reason"
        error={state.fieldErrors?.reason}
      >
        <Textarea {...wire(state, "revoke", "reason")} maxLength={2000} className="min-h-16" />
      </Field>
      <SubmitButton size="sm" variant="secondary" pendingText="Saving…">
        Withdraw confirmation
      </SubmitButton>
    </form>
  );
}

export type BankValues = {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  instructions: string;
};

export function BankForm({ initial }: { initial: BankValues }) {
  const [state, action] = useActionState(savePaymentSettings, IDLE);
  const v = (k: keyof BankValues) => state.values?.[k] ?? initial[k];
  const e = state.fieldErrors ?? {};
  const p = "bank";
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bank" htmlFor={`${p}-bankName`} optional>
          <Input {...wire(state, p, "bankName")} defaultValue={v("bankName")} maxLength={200} />
        </Field>
        <Field label="Account title" htmlFor={`${p}-accountTitle`} optional>
          <Input
            {...wire(state, p, "accountTitle")}
            defaultValue={v("accountTitle")}
            maxLength={200}
          />
        </Field>
        <Field label="Account number" htmlFor={`${p}-accountNumber`} optional>
          <Input
            {...wire(state, p, "accountNumber")}
            defaultValue={v("accountNumber")}
            maxLength={64}
          />
        </Field>
        <Field label="IBAN" htmlFor={`${p}-iban`} error={e.iban} optional>
          <Input {...wire(state, p, "iban")} defaultValue={v("iban")} maxLength={44} />
        </Field>
      </div>
      <Field
        label="Payment instructions"
        htmlFor={`${p}-instructions`}
        optional
        hint="Shown to signed-in customers on their orders, e.g. what to write as the payment reference."
      >
        <Textarea
          {...wire(state, p, "instructions")}
          defaultValue={v("instructions")}
          maxLength={2000}
        />
      </Field>
      <SubmitButton size="sm" pendingText="Saving…">
        Save bank details
      </SubmitButton>
    </form>
  );
}
