"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, type AuthState } from "../actions";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function ForgotForm() {
  const [state, action] = useActionState<AuthState, FormData>(requestPasswordReset, { status: "idle" });
  if (state.status === "success") {
    return <Notice tone="ok" title="Check your email" className="mt-8">{state.message}</Notice>;
  }
  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <Field label="Email" htmlFor="email" error={state.errors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email}
          aria-invalid={Boolean(state.errors?.email)} aria-describedby={state.errors?.email ? "email-error" : undefined} />
      </Field>
      <SubmitButton className="w-full" pendingText="Sending…">Send reset link</SubmitButton>
      <p className="text-sm text-graphite">
        <Link href="/login" className="underline-offset-4 hover:underline">Back to log in</Link>
      </p>
    </form>
  );
}
