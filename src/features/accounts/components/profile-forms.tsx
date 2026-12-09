"use client";

import { useActionState } from "react";

import { Field, Input } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { IDLE } from "@/lib/action";

import { updatePassword, updateProfile } from "../actions";

export function ProfileForm({
  fullName,
  phone,
  email,
}: {
  fullName: string;
  phone: string;
  email: string;
}) {
  const [state, action] = useActionState(updateProfile, IDLE);
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <FormMessage state={state} className="sm:col-span-2" />
      <Field label="Name" htmlFor="fullName" error={state.fieldErrors?.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          defaultValue={state.values?.fullName ?? fullName}
          {...errorProps(state, "fullName")}
        />
      </Field>
      <Field label="Phone or WhatsApp" htmlFor="phone" optional error={state.fieldErrors?.phone}>
        <Input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={state.values?.phone ?? phone}
          {...errorProps(state, "phone")}
        />
      </Field>
      <Field label="Email" htmlFor="email" hint="Your sign-in email. Contact us to change it.">
        <Input id="email" value={email} readOnly disabled />
      </Field>
      <div className="sm:col-span-2">
        <SubmitButton pendingText="Saving…">Save</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(updatePassword, IDLE);
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <FormMessage state={state} className="sm:col-span-2" />
      <input type="hidden" name="from" value="profile" />
      <Field
        label="New password"
        htmlFor="password"
        hint="At least 10 characters, with letters and numbers."
        error={state.fieldErrors?.password}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          {...errorProps(state, "password")}
        />
      </Field>
      <Field label="Repeat new password" htmlFor="confirm" error={state.fieldErrors?.confirm}>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          {...errorProps(state, "confirm")}
        />
      </Field>
      <div className="sm:col-span-2">
        <SubmitButton pendingText="Saving…">Change password</SubmitButton>
      </div>
    </form>
  );
}
