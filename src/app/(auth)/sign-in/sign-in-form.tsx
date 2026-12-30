"use client";

import Link from "next/link";
import { use, useActionState } from "react";

import { Field, Input } from "@/components/ui/field";
import { FormMessage, errorProps } from "@/components/ui/form-message";
import { Notice } from "@/components/ui/notice";
import { signIn } from "@/features/accounts/actions";
import { CheckedSubmit } from "@/features/accounts/components/robot-check";
import { IDLE } from "@/lib/action";

export function SignInForm({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = use(searchParams);
  const [state, action] = useActionState(signIn, IDLE);
  const next = typeof params.next === "string" ? params.next : "";

  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      {params.link === "expired" && (
        <Notice tone="warn" title="That link has expired or was already used.">
          Sign in below, or request a new password reset link.
        </Notice>
      )}
      {params.confirmed === "1" && <Notice tone="ok">Email confirmed. Please sign in.</Notice>}
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next} />
      <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          {...errorProps(state, "email")}
        />
      </Field>
      <Field label="Password" htmlFor="password" error={state.fieldErrors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          {...errorProps(state, "password")}
        />
      </Field>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <CheckedSubmit state={state} pendingText="Signing in…">
          Sign in
        </CheckedSubmit>
        <Link
          href="/forgot-password"
          className="text-sm text-graphite underline-offset-4 hover:text-ink hover:underline"
        >
          Forgot password?
        </Link>
      </div>
      <p className="pt-6 text-sm text-graphite rule-top">
        New customer?{" "}
        <Link
          href={next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"}
          className="font-medium text-copper underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
