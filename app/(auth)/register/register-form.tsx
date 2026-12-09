"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp, type AuthState } from "../actions";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function RegisterForm() {
  const [state, action] = useActionState<AuthState, FormData>(signUp, { status: "idle" });

  if (state.status === "success") {
    return (
      <Notice tone="ok" title="Check your email" className="mt-8">
        {state.message}
      </Notice>
    );
  }

  const err = (k: string) => state.errors?.[k];
  const a11y = (k: string) => ({ "aria-invalid": Boolean(err(k)), "aria-describedby": err(k) ? `${k}-error` : undefined });

  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      {state.message && <Notice tone="danger">{state.message}</Notice>}
      <Field label="Your name" htmlFor="fullName" error={err("fullName")}>
        <Input id="fullName" name="fullName" autoComplete="name" required defaultValue={state.values?.fullName} {...a11y("fullName")} />
      </Field>
      <Field label="Company" htmlFor="companyName" optional error={err("companyName")}>
        <Input id="companyName" name="companyName" autoComplete="organization" defaultValue={state.values?.companyName} {...a11y("companyName")} />
      </Field>
      <Field label="Phone or WhatsApp" htmlFor="phone" error={err("phone")}>
        <Input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="03XX XXXXXXX" required defaultValue={state.values?.phone} {...a11y("phone")} />
      </Field>
      <Field label="Email" htmlFor="email" error={err("email")}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} {...a11y("email")} />
      </Field>
      <Field label="Password" htmlFor="password" hint="At least 10 characters, with letters and numbers." error={err("password")}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required {...a11y("password")} />
      </Field>
      <SubmitButton className="w-full" pendingText="Creating account…">Create account</SubmitButton>
      <p className="text-xs leading-relaxed text-muted">
        By creating an account you agree to our <Link href="/terms" className="underline">terms</Link> and{" "}
        <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
      <p className="rule-top pt-6 text-sm text-graphite">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-copper underline-offset-4 hover:underline">Log in</Link>
      </p>
    </form>
  );
}
