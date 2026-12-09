"use client";

import { useActionState, useState } from "react";

import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/action";

import {
  acceptOnBehalf,
  issueQuotation,
  saveLine,
  saveLineCost,
  saveQuotationHeader,
} from "../actions";

const IDLE: ActionState = {};

/** aria wiring for fields whose ids carry a prefix (several forms on one page). */
function wire(state: ActionState, prefix: string, name: string) {
  const error = state.fieldErrors?.[name];
  return {
    id: `${prefix}-${name}`,
    name,
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": error ? `${prefix}-${name}-error` : undefined,
  };
}

export type HeaderValues = {
  currency: string;
  validUntil: string;
  discount: string;
  tax: string;
  deposit: string;
  turnaround: string;
  terms: string;
  customerNotes: string;
};

export function HeaderForm({ id, initial }: { id: string; initial: HeaderValues }) {
  const [state, action] = useActionState(saveQuotationHeader, IDLE);
  const v = (k: keyof HeaderValues) => state.values?.[k] ?? initial[k];
  const e = state.fieldErrors ?? {};
  const p = "qh";
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Currency"
          htmlFor={`${p}-currency`}
          error={e.currency}
          hint="3-letter code. PKR is suggested until the business confirms (open question Q1)."
        >
          <Input {...wire(state, p, "currency")} defaultValue={v("currency")} maxLength={3} />
        </Field>
        <Field
          label="Valid until"
          htmlFor={`${p}-validUntil`}
          error={e.validUntil}
          hint="Required before sending."
        >
          <Input {...wire(state, p, "validUntil")} type="date" defaultValue={v("validUntil")} />
        </Field>
        <Field label="Discount (amount)" htmlFor={`${p}-discount`} error={e.discount} optional>
          <Input {...wire(state, p, "discount")} inputMode="decimal" defaultValue={v("discount")} />
        </Field>
        <Field label="Tax (amount)" htmlFor={`${p}-tax`} error={e.tax} optional>
          <Input {...wire(state, p, "tax")} inputMode="decimal" defaultValue={v("tax")} />
        </Field>
        <Field
          label="Deposit before production"
          htmlFor={`${p}-deposit`}
          error={e.deposit}
          optional
          hint="Amount the customer pays before work starts. 0 for none."
        >
          <Input {...wire(state, p, "deposit")} inputMode="decimal" defaultValue={v("deposit")} />
        </Field>
        <Field
          label="Estimated turnaround"
          htmlFor={`${p}-turnaround`}
          error={e.turnaround}
          optional
          hint="As you want the customer to read it."
        >
          <Input {...wire(state, p, "turnaround")} defaultValue={v("turnaround")} maxLength={500} />
        </Field>
      </div>
      <Field label="Terms" htmlFor={`${p}-terms`} error={e.terms} optional>
        <Textarea
          {...wire(state, p, "terms")}
          defaultValue={v("terms")}
          maxLength={10000}
          className="min-h-28"
        />
      </Field>
      <Field
        label="Note to the customer"
        htmlFor={`${p}-customerNotes`}
        error={e.customerNotes}
        optional
      >
        <Textarea
          {...wire(state, p, "customerNotes")}
          defaultValue={v("customerNotes")}
          maxLength={5000}
        />
      </Field>
      <SubmitButton size="sm" pendingText="Saving…">
        Save details
      </SubmitButton>
    </form>
  );
}

export type LineValues = {
  description: string;
  details: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  requiresArtwork: boolean;
};

const EMPTY_LINE: LineValues = {
  description: "",
  details: "",
  quantity: "",
  unit: "pcs",
  unitPrice: "",
  requiresArtwork: true,
};

export function LineForm({
  quotationId,
  lineId,
  initial = EMPTY_LINE,
}: {
  quotationId: string;
  lineId?: string;
  initial?: LineValues;
}) {
  const [state, action] = useActionState(saveLine, IDLE);
  // A new-line form clears itself after each successful add.
  const resetKey = !lineId && state.ok ? state.message : "line";
  const v = (k: Exclude<keyof LineValues, "requiresArtwork">) =>
    lineId || !state.ok ? (state.values?.[k] ?? initial[k]) : initial[k];
  const e = state.fieldErrors ?? {};
  const p = lineId ? `l-${lineId.slice(0, 8)}` : "l-new";
  return (
    <form action={action} className="space-y-3" key={resetKey}>
      <input type="hidden" name="quotationId" value={quotationId} />
      {lineId && <input type="hidden" name="lineId" value={lineId} />}
      <FormMessage state={state} />
      <Field label="Item" htmlFor={`${p}-description`} error={e.description}>
        <Input
          {...wire(state, p, "description")}
          defaultValue={v("description")}
          maxLength={1000}
        />
      </Field>
      <Field label="Details the customer sees" htmlFor={`${p}-details`} error={e.details} optional>
        <Textarea
          {...wire(state, p, "details")}
          defaultValue={v("details")}
          maxLength={4000}
          className="min-h-20"
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Quantity" htmlFor={`${p}-quantity`} error={e.quantity}>
          <Input {...wire(state, p, "quantity")} inputMode="decimal" defaultValue={v("quantity")} />
        </Field>
        <Field label="Unit" htmlFor={`${p}-unit`} error={e.unit}>
          <Input {...wire(state, p, "unit")} defaultValue={v("unit")} maxLength={20} />
        </Field>
        <Field label="Unit price" htmlFor={`${p}-unitPrice`} error={e.unitPrice}>
          <Input
            {...wire(state, p, "unitPrice")}
            inputMode="decimal"
            defaultValue={v("unitPrice")}
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="requiresArtwork" defaultChecked={initial.requiresArtwork} />
        Needs artwork approval before production
      </label>
      <SubmitButton size="sm" variant={lineId ? "secondary" : "primary"} pendingText="Saving…">
        {lineId ? "Save line" : "Add line"}
      </SubmitButton>
    </form>
  );
}

export type CostValues = { route: string; partnerId: string; unitCost: string; notes: string };

export function CostForm({
  quotationId,
  lineId,
  initial,
  partners,
  editable,
}: {
  quotationId: string;
  lineId: string;
  initial: CostValues;
  partners: { id: string; name: string }[];
  editable: boolean;
}) {
  const [state, action] = useActionState(saveLineCost, IDLE);
  const [route, setRoute] = useState(state.values?.route ?? initial.route);
  const v = (k: keyof CostValues) => state.values?.[k] ?? initial[k];
  const e = state.fieldErrors ?? {};
  const p = `c-${lineId.slice(0, 8)}`;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="quotationId" value={quotationId} />
      <input type="hidden" name="lineId" value={lineId} />
      <FormMessage state={state} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Made by" htmlFor={`${p}-route`} error={e.route}>
          <Select
            {...wire(state, p, "route")}
            value={route}
            onChange={(ev) => setRoute(ev.target.value)}
          >
            <option value="in_house">In-house</option>
            <option value="partner">Partner</option>
          </Select>
        </Field>
        {route === "partner" ? (
          <Field label="Partner" htmlFor={`${p}-partnerId`} error={e.partnerId} optional>
            <Select {...wire(state, p, "partnerId")} defaultValue={v("partnerId")}>
              <option value="">Not chosen</option>
              {partners.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <input type="hidden" name="partnerId" value="" />
        )}
        <Field label="Unit cost" htmlFor={`${p}-unitCost`} error={e.unitCost} optional>
          <Input {...wire(state, p, "unitCost")} inputMode="decimal" defaultValue={v("unitCost")} />
        </Field>
      </div>
      <Field label="Cost notes" htmlFor={`${p}-notes`} error={e.notes} optional>
        <Textarea
          {...wire(state, p, "notes")}
          defaultValue={v("notes")}
          maxLength={4000}
          className="min-h-16"
        />
      </Field>
      {editable && (
        <SubmitButton size="sm" variant="secondary" pendingText="Saving…">
          Save internal cost
        </SubmitButton>
      )}
    </form>
  );
}

export function IssueForm({ id }: { id: string }) {
  const [state, action] = useActionState(issueQuotation, IDLE);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <SubmitButton pendingText="Sending…">Send to customer</SubmitButton>
      <p className="text-xs text-graphite">
        After sending, the quotation cannot be edited. To change it, create a revision.
      </p>
    </form>
  );
}

export function AcceptOnBehalfForm({
  id,
  addresses,
}: {
  id: string;
  addresses: { id: string; label: string }[];
}) {
  const [state, action] = useActionState(acceptOnBehalf, IDLE);
  if (state.ok) return <FormMessage state={state} />;
  const e = state.fieldErrors ?? {};
  const p = "aob";
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <Field label="Deliver to" htmlFor={`${p}-addressId`} optional>
        <Select id={`${p}-addressId`} name="addressId" defaultValue="">
          <option value="">Decide later</option>
          {addresses.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Customer's PO reference" htmlFor={`${p}-poReference`} optional>
        <Input id={`${p}-poReference`} name="poReference" maxLength={100} />
      </Field>
      <Field label="How did the customer accept?" htmlFor={`${p}-note`} error={e.note}>
        <Textarea {...wire(state, p, "note")} maxLength={2000} className="min-h-16" />
      </Field>
      <SubmitButton size="sm" variant="secondary" pendingText="Accepting…">
        Accept on behalf
      </SubmitButton>
    </form>
  );
}
