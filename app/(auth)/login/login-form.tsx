"use client";

import Link from "next/link";
import { use, useActionState } from "react";
import { signIn, type AuthState } from "../actions";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";

export function LoginForm({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = use(searchParams);
  const [state, action] = useActionState<AuthState, FormData>(signIn, { status: "idle" });
  const next = typeof params.next === "string" ? params.next : "";

  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      {params.link === "expired" && (
        <Notice tone="warn" title="That link has expired or was already used.">
          Log in below, or request a new password reset link.
        </Notice>
      )}
      {state.message && <Notice tone="danger">{state.message}</Notice>}
      <input type="hidden" name="next" value={next} />
      <Field label="Email" htmlFor="email" error={state.errors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email}
          aria-invalid={Boolean(state.errors?.email)} aria-describedby={state.errors?.email ? "email-error" : undefined} />
      </Field>
      <Field label="Password" htmlFor="password" error={state.errors?.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required
          aria-invalid={Boolean(state.errors?.password)} aria-describedby={state.errors?.password ? "password-error" : undefined} />
      </Field>
      <div className="flex items-center justify-between pt-1">
        <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
        <Link href="/forgot-password" className="text-sm text-graphite underline-offset-4 hover:text-ink hover:underline">
          Forgot password?
        </Link>
      </div>
      <p className="rule-top pt-6 text-sm text-graphite">
        New customer?{" "}
        <Link href="/register" className="font-medium text-copper underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
