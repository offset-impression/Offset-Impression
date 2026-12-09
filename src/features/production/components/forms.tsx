"use client";

import { startTransition, useActionState, useState, useTransition } from "react";

import { buttonClass } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/action";
import { createClient } from "@/lib/supabase/client";

import { createJob, moveJob, prepareQcPhotos, recordQc, savePartner, updateJob } from "../actions";
import { JOB_MOVES, type JobStatus } from "../schemas";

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

export type Option = { id: string; label: string };
export type JobValues = {
  quantity: string;
  route: "in_house" | "partner";
  partnerId: string;
  instructions: string;
  plannedStart: string;
  plannedDue: string;
  assignedTo: string;
};

/** New job card (orderId + orderItemId) or edit an existing one (jobId). */
export function JobForm({
  orderId,
  orderItemId,
  jobId,
  initial,
  partners,
  people,
  prefix = "job",
}: {
  orderId?: string;
  orderItemId?: string;
  jobId?: string;
  initial: JobValues;
  partners: Option[];
  people: Option[];
  prefix?: string;
}) {
  const [state, action] = useActionState(jobId ? updateJob : createJob, IDLE);
  const v = (k: keyof JobValues) => state.values?.[k] ?? initial[k];
  const [route, setRoute] = useState(v("route"));
  const e = state.fieldErrors ?? {};
  const p = prefix;
  return (
    <form action={action} className="space-y-4">
      {jobId ? (
        <input type="hidden" name="jobId" value={jobId} />
      ) : (
        <>
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="orderItemId" value={orderItemId} />
        </>
      )}
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Quantity to produce" htmlFor={`${p}-quantity`} error={e.quantity} optional>
          <Input {...wire(state, p, "quantity")} inputMode="decimal" defaultValue={v("quantity")} />
        </Field>
        <Field label="Made by" htmlFor={`${p}-route`} error={e.route}>
          <Select
            {...wire(state, p, "route")}
            value={route}
            onChange={(ev) => setRoute(ev.target.value as JobValues["route"])}
          >
            <option value="in_house">Our own team</option>
            <option value="partner" disabled={!partners.length}>
              A production partner{partners.length ? "" : " (add partners first)"}
            </option>
          </Select>
        </Field>
        {route === "partner" && (
          <Field label="Partner" htmlFor={`${p}-partnerId`} error={e.partnerId}>
            <Select {...wire(state, p, "partnerId")} defaultValue={v("partnerId")}>
              <option value="">Choose…</option>
              {partners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Assigned to" htmlFor={`${p}-assignedTo`} error={e.assignedTo} optional>
          <Select {...wire(state, p, "assignedTo")} defaultValue={v("assignedTo")}>
            <option value="">Nobody yet</option>
            {people.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Planned start" htmlFor={`${p}-plannedStart`} error={e.plannedStart} optional>
          <Input type="date" {...wire(state, p, "plannedStart")} defaultValue={v("plannedStart")} />
        </Field>
        <Field label="Due" htmlFor={`${p}-plannedDue`} error={e.plannedDue} optional>
          <Input type="date" {...wire(state, p, "plannedDue")} defaultValue={v("plannedDue")} />
        </Field>
      </div>
      <Field
        label="Instructions for the floor"
        htmlFor={`${p}-instructions`}
        error={e.instructions}
        optional
      >
        <Textarea
          {...wire(state, p, "instructions")}
          maxLength={10000}
          defaultValue={v("instructions")}
        />
      </Field>
      <SubmitButton size="sm" pendingText="Saving…">
        {jobId ? "Save job card" : "Create job card"}
      </SubmitButton>
    </form>
  );
}

export function MoveJobForm({ jobId, status }: { jobId: string; status: JobStatus }) {
  const [state, action] = useActionState(moveJob, IDLE);
  const moves = JOB_MOVES[status];
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="jobId" value={jobId} />
      <FormMessage state={state} />
      {moves.length ? (
        <div className="flex flex-wrap gap-2">
          {moves.map((m, i) =>
            m.to === "cancelled" ? (
              <button
                key={m.to}
                type="submit"
                name="to"
                value={m.to}
                className={buttonClass("ghost", "sm")}
                onClick={(ev) => {
                  if (!window.confirm("Cancel this job card? This cannot be undone."))
                    ev.preventDefault();
                }}
              >
                {m.label}
              </button>
            ) : (
              <SubmitButton
                key={m.to}
                name="to"
                value={m.to}
                size="sm"
                variant={i === 0 ? "primary" : "secondary"}
                pendingText="Saving…"
              >
                {m.label}
              </SubmitButton>
            ),
          )}
        </div>
      ) : (
        <p className="text-sm text-graphite">No further steps for this job.</p>
      )}
    </form>
  );
}

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";

/** Record an inspection on a completed job, with optional photos (private bucket). */
export function QcForm({ jobId, checklist }: { jobId: string; checklist: string }) {
  const [state, action] = useActionState(recordQc, IDLE);
  const [pending, start] = useTransition();
  const [photoError, setPhotoError] = useState<string>();
  const e = state.fieldErrors ?? {};
  const v = (k: string, d = "") => (state.ok ? d : (state.values?.[k] ?? d));
  const p = "qc";
  return (
    <form
      key={state.ok ? state.message : "qc"}
      className="space-y-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        const files = data
          .getAll("photos")
          .filter((f): f is File => f instanceof File && f.size > 0);
        data.delete("photos");
        start(async () => {
          setPhotoError(undefined);
          if (files.length) {
            const prepared = await prepareQcPhotos(
              jobId,
              files.map((f) => ({ name: f.name, size: f.size })),
            );
            if (!prepared.ok) return setPhotoError(prepared.message);
            const storage = createClient().storage.from("qc-photos");
            for (const [i, f] of files.entries()) {
              const { error } = await storage.upload(prepared.paths[i], f, {
                upsert: false,
                contentType: f.type || undefined,
              });
              if (error) return setPhotoError(`${f.name} did not upload. Please try again.`);
              data.append("photoPath", prepared.paths[i]);
            }
          }
          startTransition(() => action(data));
        });
      }}
    >
      <input type="hidden" name="jobId" value={jobId} />
      <FormMessage state={state} />
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Result</legend>
        <div className="flex flex-wrap gap-4 text-sm">
          {[
            ["pass", "Pass"],
            ["rework", "Needs rework"],
            ["fail", "Fail"],
          ].map(([value, label]) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="result"
                value={value}
                defaultChecked={v("result", "pass") === value}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field
        label="Checks done (one per line)"
        htmlFor={`${p}-checklist`}
        error={e.checklist}
        hint="Your standard checklist is still to be added (open question Q10)."
        optional
      >
        <Textarea
          {...wire(state, p, "checklist")}
          className="min-h-20"
          defaultValue={v("checklist", checklist)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Quantity inspected" htmlFor={`${p}-inspected`} error={e.inspected} optional>
          <Input
            {...wire(state, p, "inspected")}
            inputMode="decimal"
            defaultValue={v("inspected")}
          />
        </Field>
        <Field label="Quantity rejected" htmlFor={`${p}-rejected`} error={e.rejected} optional>
          <Input {...wire(state, p, "rejected")} inputMode="decimal" defaultValue={v("rejected")} />
        </Field>
      </div>
      <Field label="Notes (required unless it passed)" htmlFor={`${p}-notes`} error={e.notes}>
        <Textarea {...wire(state, p, "notes")} className="min-h-20" defaultValue={v("notes")} />
      </Field>
      <Field
        label="Photos"
        htmlFor={`${p}-photos`}
        error={photoError}
        hint="Up to 10 photos, JPG, PNG or WebP, 10 MB each. Only staff can see them."
        optional
      >
        <input
          id={`${p}-photos`}
          name="photos"
          type="file"
          multiple
          accept={PHOTO_ACCEPT}
          className="block text-sm"
          aria-invalid={Boolean(photoError) || undefined}
          aria-describedby={photoError ? `${p}-photos-error` : undefined}
        />
      </Field>
      <SubmitButton size="sm" disabled={pending} pendingText="Saving…">
        {pending ? "Uploading…" : "Record quality check"}
      </SubmitButton>
    </form>
  );
}

export type PartnerValues = {
  name: string;
  contactName: string;
  phone: string;
  email: string;
  capabilities: string;
};

export function PartnerForm({ id, initial }: { id?: string; initial: PartnerValues }) {
  const [state, action] = useActionState(savePartner, IDLE);
  const e = state.fieldErrors ?? {};
  const v = (k: keyof PartnerValues) => (state.ok && !id ? "" : (state.values?.[k] ?? initial[k]));
  const p = id ? `pt-${id.slice(0, 8)}` : "pt-new";
  return (
    <form action={action} key={state.ok && !id ? state.message : p} className="space-y-4">
      {id && <input type="hidden" name="id" value={id} />}
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor={`${p}-name`} error={e.name}>
          <Input {...wire(state, p, "name")} defaultValue={v("name")} maxLength={200} />
        </Field>
        <Field label="Contact person" htmlFor={`${p}-contactName`} error={e.contactName} optional>
          <Input {...wire(state, p, "contactName")} defaultValue={v("contactName")} />
        </Field>
        <Field label="Phone" htmlFor={`${p}-phone`} error={e.phone} optional>
          <Input {...wire(state, p, "phone")} type="tel" defaultValue={v("phone")} />
        </Field>
        <Field label="Email" htmlFor={`${p}-email`} error={e.email} optional>
          <Input {...wire(state, p, "email")} type="email" defaultValue={v("email")} />
        </Field>
      </div>
      <Field label="What they do" htmlFor={`${p}-capabilities`} error={e.capabilities} optional>
        <Textarea
          {...wire(state, p, "capabilities")}
          className="min-h-20"
          defaultValue={v("capabilities")}
        />
      </Field>
      <SubmitButton size="sm" pendingText="Saving…">
        {id ? "Save partner" : "Add partner"}
      </SubmitButton>
    </form>
  );
}
