"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Field, Input } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { signUp } from "@/features/accounts/actions";
import { CheckedSubmit } from "@/features/accounts/components/robot-check";
import { IDLE } from "@/lib/action";

export function SignUpForm() {
  const [state, action] = useActionState(signUp, IDLE);
  if (state.ok) {
    return (
      <div className="mt-8 space-y-4">
        <FormMessage state={state} />
        <p className="text-sm text-graphite">
          Did not get it? Check your spam folder. The link works once and expires after 24 hours.
        </p>
      </div>
    );
  }
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Your name" htmlFor="fullName" error={e.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          defaultValue={state.values?.fullName}
          {...errorProps(state, "fullName")}
        />
      </Field>
      <Field label="Phone or WhatsApp" htmlFor="phone" error={e.phone}>
        <Input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="03XX XXXXXXX"
          defaultValue={state.values?.phone}
          {...errorProps(state, "phone")}
        />
      </Field>
      <Field label="Email" htmlFor="email" error={e.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          {...errorProps(state, "email")}
        />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        hint="At least 10 characters, with letters and numbers."
        error={e.password}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          {...errorProps(state, "password")}
        />
      </Field>
      <CheckedSubmit state={state} pendingText="Creating account…">
        Create account
      </CheckedSubmit>
      <p className="text-xs leading-relaxed text-muted">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="underline">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline">
          privacy policy
        </Link>
        .
      </p>
      <p className="pt-6 text-sm text-graphite rule-top">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="font-medium text-copper underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
