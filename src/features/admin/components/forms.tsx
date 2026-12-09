"use client";

import { useActionState } from "react";

import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { IDLE } from "@/lib/action";

import { addAccountMember, addStaff, updateSiteSettings } from "../actions";

export function AddStaffForm() {
  const [state, action] = useActionState(addStaff, IDLE);
  return (
    <form
      action={action}
      className="grid gap-5 sm:grid-cols-[1fr_12rem_auto] sm:items-end"
      noValidate
    >
      <FormMessage state={state} className="sm:col-span-3" />
      <Field label="Their sign-in email" htmlFor="email" error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="off"
          defaultValue={state.ok ? "" : state.values?.email}
          {...errorProps(state, "email")}
        />
      </Field>
      <Field label="Role" htmlFor="role" error={state.fieldErrors?.role}>
        <Select id="role" name="role" defaultValue={state.values?.role ?? "production"}>
          <option value="production">Production</option>
          <option value="admin">Admin</option>
        </Select>
      </Field>
      <SubmitButton pendingText="Adding…">Add to staff</SubmitButton>
    </form>
  );
}

export function AddMemberForm({ accountId }: { accountId: string }) {
  const [state, action] = useActionState(addAccountMember, IDLE);
  return (
    <form
      action={action}
      className="grid gap-5 sm:grid-cols-[1fr_10rem_auto] sm:items-end"
      noValidate
    >
      <FormMessage state={state} className="sm:col-span-3" />
      <input type="hidden" name="accountId" value={accountId} />
      <Field label="Their sign-in email" htmlFor="member-email" error={state.fieldErrors?.email}>
        <Input
          id="member-email"
          name="email"
          type="email"
          autoComplete="off"
          defaultValue={state.ok ? "" : state.values?.email}
        />
      </Field>
      <Field label="Role" htmlFor="member-role" error={state.fieldErrors?.role}>
        <Select id="member-role" name="role" defaultValue={state.values?.role ?? "member"}>
          <option value="member">Member</option>
          <option value="approver">Approver</option>
          <option value="owner">Owner</option>
        </Select>
      </Field>
      <SubmitButton pendingText="Adding…">Add member</SubmitButton>
    </form>
  );
}

export type SiteSettings = {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  businessHours: string;
};

export function SiteSettingsForm({ initial }: { initial: SiteSettings }) {
  const [state, action] = useActionState(updateSiteSettings, IDLE);
  const v = (k: keyof SiteSettings) => state.values?.[k] ?? initial[k];
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <FormMessage state={state} className="sm:col-span-2" />
      <Field
        label="Phone"
        htmlFor="phone"
        optional
        error={state.fieldErrors?.phone}
        hint="Example: +92 21 1234 5678"
      >
        <Input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={v("phone")}
          {...errorProps(state, "phone")}
        />
      </Field>
      <Field
        label="WhatsApp number"
        htmlFor="whatsapp"
        optional
        error={state.fieldErrors?.whatsapp}
        hint="Used for the WhatsApp buttons. Include the country code."
      >
        <Input
          id="whatsapp"
          name="whatsapp"
          type="tel"
          defaultValue={v("whatsapp")}
          {...errorProps(state, "whatsapp")}
        />
      </Field>
      <Field label="Email" htmlFor="email" optional error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={v("email")}
          {...errorProps(state, "email")}
        />
      </Field>
      <Field
        label="Business hours"
        htmlFor="businessHours"
        optional
        error={state.fieldErrors?.businessHours}
        hint="Example: Mon–Sat, 9:00–18:00"
      >
        <Input
          id="businessHours"
          name="businessHours"
          defaultValue={v("businessHours")}
          {...errorProps(state, "businessHours")}
        />
      </Field>
      <Field
        label="Address"
        htmlFor="address"
        optional
        error={state.fieldErrors?.address}
        className="sm:col-span-2"
      >
        <Textarea
          id="address"
          name="address"
          defaultValue={v("address")}
          {...errorProps(state, "address")}
        />
      </Field>
      <div className="sm:col-span-2">
        <SubmitButton pendingText="Saving…">Save details</SubmitButton>
      </div>
    </form>
  );
}
