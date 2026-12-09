"use client";

import { startTransition, useActionState, useState, useTransition } from "react";

import { buttonClass } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/action";
import { createClient } from "@/lib/supabase/client";

import {
  createShipment,
  moveShipment,
  prepareDeliveryProof,
  reorder,
  saveShipment,
} from "../actions";
import {
  DELIVERY_METHOD,
  DELIVERY_PROOF_ACCEPT,
  MOVE_TEXT,
  SHIPMENT_MOVES,
  type ShipmentStatus,
  checkDeliveryProof,
} from "../schemas";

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

export type ShipmentValues = {
  method: string;
  carrier: string;
  trackingRef: string;
  trackingUrl: string;
  note: string;
};

export function ShipmentForm({
  orderId,
  shipmentId,
  initial,
}: {
  orderId?: string;
  shipmentId?: string;
  initial: ShipmentValues;
}) {
  const [state, action] = useActionState(shipmentId ? saveShipment : createShipment, IDLE);
  const e = state.fieldErrors ?? {};
  const v = (k: keyof ShipmentValues) =>
    state.ok && !shipmentId ? initial[k] : (state.values?.[k] ?? initial[k]);
  const p = shipmentId ? `sh-${shipmentId.slice(0, 8)}` : "sh-new";
  return (
    <form action={action} key={state.ok && !shipmentId ? state.message : p} className="space-y-4">
      {shipmentId ? (
        <input type="hidden" name="shipmentId" value={shipmentId} />
      ) : (
        <input type="hidden" name="orderId" value={orderId} />
      )}
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Delivery method" htmlFor={`${p}-method`} error={e.method}>
          <Select {...wire(state, p, "method")} defaultValue={v("method")}>
            {Object.entries(DELIVERY_METHOD).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Courier or driver" htmlFor={`${p}-carrier`} error={e.carrier} optional>
          <Input {...wire(state, p, "carrier")} defaultValue={v("carrier")} maxLength={120} />
        </Field>
        <Field label="Tracking number" htmlFor={`${p}-trackingRef`} error={e.trackingRef} optional>
          <Input
            {...wire(state, p, "trackingRef")}
            defaultValue={v("trackingRef")}
            maxLength={120}
          />
        </Field>
        <Field label="Tracking link" htmlFor={`${p}-trackingUrl`} error={e.trackingUrl} optional>
          <Input
            {...wire(state, p, "trackingUrl")}
            type="url"
            placeholder="https://"
            defaultValue={v("trackingUrl")}
          />
        </Field>
      </div>
      <Field
        label="Note to the customer"
        htmlFor={`${p}-note`}
        error={e.note}
        hint="The customer sees this on their order."
        optional
      >
        <Textarea
          {...wire(state, p, "note")}
          className="min-h-16"
          maxLength={2000}
          defaultValue={v("note")}
        />
      </Field>
      <SubmitButton size="sm" variant={shipmentId ? "secondary" : "primary"} pendingText="Saving…">
        {shipmentId ? "Save details" : "Add shipment"}
      </SubmitButton>
    </form>
  );
}

/** Move a shipment on; "delivered" can record who received it and a signed slip or photo. */
export function ShipmentMoveForm({
  shipmentId,
  status,
}: {
  shipmentId: string;
  status: ShipmentStatus;
}) {
  const [state, action] = useActionState(moveShipment, IDLE);
  const moves = SHIPMENT_MOVES[status];
  const [picked, setTo] = useState<ShipmentStatus | "">(moves[0] ?? "");
  // After a move the choices change; fall back to the first new one.
  const to = picked && moves.includes(picked) ? picked : (moves[0] ?? "");
  const [pending, start] = useTransition();
  const [fileError, setFileError] = useState<string>();
  if (!moves.length) return state.message ? <FormMessage state={state} /> : null;
  const p = `mv-${shipmentId.slice(0, 8)}`;
  return (
    <form
      className="space-y-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        const file = data.get("proof");
        data.delete("proof");
        start(async () => {
          setFileError(undefined);
          if (to === "delivered" && file instanceof File && file.size > 0) {
            const problem = checkDeliveryProof(file);
            if (problem) return setFileError(problem);
            const prepared = await prepareDeliveryProof(shipmentId, {
              name: file.name,
              size: file.size,
            });
            if (!prepared.ok) return setFileError(prepared.message);
            const { error } = await createClient()
              .storage.from("delivery-proofs")
              .upload(prepared.path, file, { upsert: false, contentType: file.type || undefined });
            if (error) return setFileError("The file did not upload. Please try again.");
            data.set("proofPath", prepared.path);
          }
          startTransition(() => action(data));
        });
      }}
    >
      <input type="hidden" name="shipmentId" value={shipmentId} />
      <FormMessage state={state} />
      <Field label="What happened" htmlFor={`${p}-to`}>
        <Select
          id={`${p}-to`}
          name="to"
          value={to}
          onChange={(ev) => setTo(ev.target.value as ShipmentStatus)}
        >
          {moves.map((m) => (
            <option key={m} value={m}>
              {MOVE_TEXT[m]}
            </option>
          ))}
        </Select>
      </Field>
      {to === "delivered" && (
        <>
          <Field label="Received by" htmlFor={`${p}-receivedBy`} optional>
            <Input id={`${p}-receivedBy`} name="receivedBy" maxLength={200} />
          </Field>
          <Field
            label="Signed delivery slip or photo"
            htmlFor={`${p}-proof`}
            error={fileError}
            hint="PDF, JPG, PNG or WebP, up to 10 MB. The customer can see it."
            optional
          >
            <input
              id={`${p}-proof`}
              name="proof"
              type="file"
              accept={DELIVERY_PROOF_ACCEPT}
              className="block text-sm"
              aria-invalid={Boolean(fileError) || undefined}
              aria-describedby={fileError ? `${p}-proof-error` : undefined}
            />
          </Field>
        </>
      )}
      <SubmitButton size="sm" disabled={pending} pendingText="Saving…">
        {pending ? "Uploading…" : "Update shipment"}
      </SubmitButton>
    </form>
  );
}

export function ReorderForm({ orderId }: { orderId: string }) {
  const [state, action] = useActionState(reorder, IDLE);
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" className={buttonClass("primary", "sm")} onClick={() => setOpen(true)}>
        Order again
      </button>
    );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <FormMessage state={state} />
      <p className="text-sm text-graphite">
        We will send you a new quotation for the same items. Prices may have changed.
      </p>
      <Field label="Anything different this time?" htmlFor="reorder-notes" optional>
        <Textarea
          id="reorder-notes"
          name="notes"
          maxLength={4000}
          className="min-h-20"
          placeholder="For example: 10,000 pieces instead of 5,000"
        />
      </Field>
      <SubmitButton size="sm" pendingText="Sending…">
        Send reorder request
      </SubmitButton>
    </form>
  );
}
