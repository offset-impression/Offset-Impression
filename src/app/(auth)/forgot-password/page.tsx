"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Field, Input } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { requestPasswordReset } from "@/features/accounts/actions";
import { CheckedSubmit } from "@/features/accounts/components/robot-check";
import { IDLE } from "@/lib/action";

export default function ForgotPasswordPage() {
  const [state, action] = useActionState(requestPasswordReset, IDLE);
  return (
    <>
      <h1 className="text-title font-semibold">Reset your password</h1>
      <p className="mt-2 text-graphite">We will email you a link to choose a new password.</p>
      <form action={action} className="mt-8 space-y-5" noValidate>
        <FormMessage state={state} />
        {!state.ok && (
          <>
            <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={state.values?.email}
                {...errorProps(state, "email")}
              />
            </Field>
            <CheckedSubmit state={state} pendingText="Sending…">
              Send reset link
            </CheckedSubmit>
          </>
        )}
        <p className="pt-6 text-sm rule-top">
          <Link href="/sign-in" className="text-copper underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </>
  );
}
