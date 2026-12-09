"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, siteUrl } from "@/lib/env";
import {
  fieldErrors,
  forgotPasswordSchema,
  resetPasswordSchema,
  safeNext,
  signInSchema,
  signUpSchema,
  type FieldErrors,
} from "@/lib/validation/auth";

export type AuthState = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: FieldErrors;
  values?: Record<string, string>;
};

const NOT_CONNECTED: AuthState = {
  status: "error",
  message: "Accounts are not switched on yet: the database has not been connected. Please try again later.",
};

function values(formData: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));
}

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONNECTED;
  const input = values(formData, ["email", "password"]);
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", errors: fieldErrors(parsed.error), values: { email: input.email } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    const unconfirmed = error.code === "email_not_confirmed";
    return {
      status: "error",
      message: unconfirmed
        ? "Please confirm your email address first. We sent you a link when you registered."
        : "The email or password is not correct.",
      values: { email: input.email },
    };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONNECTED;
  const input = values(formData, ["fullName", "companyName", "phone", "email", "password"]);
  const parsed = signUpSchema.safeParse(input);
  const safeValues = { ...input, password: "" }; // never send the password back
  if (!parsed.success) {
    return { status: "error", errors: fieldErrors(parsed.error), values: safeValues };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=/account`,
      data: {
        full_name: parsed.data.fullName,
        company_name: parsed.data.companyName || null,
        phone: parsed.data.phone,
      },
    },
  });

  if (error) {
    const weak = error.code === "weak_password";
    return {
      status: "error",
      message: weak
        ? "Please choose a stronger password."
        : "We could not create your account right now. Please try again in a few minutes.",
      values: safeValues,
    };
  }
  // Same message whether or not the email already exists (privacy).
  return {
    status: "success",
    message: `We have sent a confirmation link to ${parsed.data.email}. Open it to activate your account.`,
  };
}

export async function requestPasswordReset(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONNECTED;
  const input = values(formData, ["email"]);
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", errors: fieldErrors(parsed.error), values: input };
  }
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reset-password`,
  });
  return {
    status: "success",
    message: "If an account exists for this email, a reset link is on its way. It expires in one hour.",
  };
}

export async function updatePassword(_: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return NOT_CONNECTED;
  const parsed = resetPasswordSchema.safeParse(values(formData, ["password", "confirm"]));
  if (!parsed.success) {
    return { status: "error", errors: fieldErrors(parsed.error) };
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return { status: "error", message: "Your reset link has expired. Please request a new one." };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      status: "error",
      message:
        error.code === "same_password"
          ? "Please choose a password you have not used before."
          : "We could not update your password. Please request a new link.",
    };
  }
  redirect("/account?password=updated");
}
