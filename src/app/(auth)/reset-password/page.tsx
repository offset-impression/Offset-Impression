"use client";

import { useActionState } from "react";

import { Field, Input } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { updatePassword } from "@/features/accounts/actions";
import { IDLE } from "@/lib/action";

export default function ResetPasswordPage() {
  const [state, action] = useActionState(updatePassword, IDLE);
  return (
    <>
      <h1 className="text-title font-semibold">Choose a new password</h1>
      <form action={action} className="mt-8 space-y-5" noValidate>
        <FormMessage state={state} />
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
        <SubmitButton pendingText="Saving…">Save password</SubmitButton>
      </form>
    </>
  );
}
