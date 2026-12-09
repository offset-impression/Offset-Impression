"use client";

import { useActionState } from "react";
import { updatePassword, type AuthState } from "../actions";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function ResetForm() {
  const [state, action] = useActionState<AuthState, FormData>(updatePassword, { status: "idle" });
  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      {state.message && <Notice tone="danger">{state.message}</Notice>}
      <Field label="New password" htmlFor="password" hint="At least 10 characters, with letters and numbers." error={state.errors?.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required
          aria-invalid={Boolean(state.errors?.password)} aria-describedby={state.errors?.password ? "password-error" : undefined} />
      </Field>
      <Field label="Repeat new password" htmlFor="confirm" error={state.errors?.confirm}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required
          aria-invalid={Boolean(state.errors?.confirm)} aria-describedby={state.errors?.confirm ? "confirm-error" : undefined} />
      </Field>
      <SubmitButton className="w-full" pendingText="Saving…">Save new password</SubmitButton>
    </form>
  );
}
