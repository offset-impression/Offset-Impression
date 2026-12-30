"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { formValues, invalid, safeNext, type ActionState } from "@/lib/action";
import {
  ACTIVE_ACCOUNT_COOKIE,
  getViewer,
  requireAccount,
  requireUser,
  requireUserUncached,
} from "@/lib/auth/session";
import { publicEnv } from "@/lib/env/public";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

import {
  accountSchema,
  addressSchema,
  forgotPasswordSchema,
  newPasswordSchema,
  orNull,
  profileSchema,
  signInSchema,
  signUpSchema,
} from "./schemas";

const site = publicEnv.NEXT_PUBLIC_SITE_URL;

const ROBOT_CHECK_FAILED =
  "We could not confirm that you are not a robot. Please try again, or reload the page.";

/**
 * Spam-check token for Supabase Auth, which verifies it (see docs/07, "Spam check").
 * Not verified here as well: a token works only once.
 */
function captchaToken(formData: FormData) {
  return String(formData.get("captchaToken") ?? "") || undefined;
}

// ---------------------------------------------------------------------------
// Sign in / sign up / passwords
// ---------------------------------------------------------------------------

export async function signIn(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = formValues(formData, ["email", "password"]);
  const parsed = signInSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, { email: values.email });

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    ...parsed.data,
    options: { captchaToken: captchaToken(formData) },
  });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "captcha_failed"
          ? ROBOT_CHECK_FAILED
          : error.code === "email_not_confirmed"
            ? "Please confirm your email address first. We sent you a link when you signed up."
            : "The email or password is not correct.",
      values: { email: values.email },
    };
  }
  const viewer = await getViewer();
  if (!viewer) {
    // Signed in, but the database could not return the person's details (for example a
    // database update that has not been applied). Say so instead of looping to sign-in.
    console.error("Sign-in succeeded but my_context returned nothing");
    await supabase.auth.signOut();
    return {
      ok: false,
      message:
        "Your password is correct, but we could not load your account. Please tell the website team (code: CONTEXT).",
      values: { email: values.email },
    };
  }
  const fallback = viewer.staffRole ? "/admin" : "/account";
  redirect(safeNext(formData.get("next"), fallback));
}

export async function signUp(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = formValues(formData, ["fullName", "phone", "email", "password"]);
  const safe = { ...values, password: "" };
  const parsed = signUpSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, safe);

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      captchaToken: captchaToken(formData),
      emailRedirectTo: `${site}/auth/callback?next=/onboarding`,
      data: { full_name: parsed.data.fullName, phone: parsed.data.phone },
    },
  });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "captcha_failed"
          ? ROBOT_CHECK_FAILED
          : error.code === "weak_password"
            ? "Please choose a stronger password."
            : error.code === "over_email_send_rate_limit"
              ? "Too many emails were sent just now. Please try again in a few minutes."
              : "We could not create your account right now. Please try again in a few minutes.",
      values: safe,
    };
  }
  // Same message whether or not the email is already registered (privacy).
  return {
    ok: true,
    message: `We have sent a confirmation link to ${parsed.data.email}. Open it to activate your account.`,
  };
}

export async function requestPasswordReset(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const values = formValues(formData, ["email"]);
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    captchaToken: captchaToken(formData),
    redirectTo: `${site}/auth/callback?next=/reset-password`,
  });
  // Other errors are not shown, so nobody can test which emails have an account.
  if (error?.code === "captcha_failed") return { ok: false, message: ROBOT_CHECK_FAILED, values };
  return {
    ok: true,
    message:
      "If an account exists for this email, a reset link is on its way. It expires in one hour.",
  };
}

export async function updatePassword(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = newPasswordSchema.safeParse(formValues(formData, ["password", "confirm"]));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return { ok: false, message: "Your link has expired. Please request a new one." };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "same_password"
          ? "Please choose a password you have not used before."
          : error.code === "reauthentication_needed"
            ? "For your security, please sign in again before changing your password."
            : "We could not update your password. Please try again.",
    };
  }
  if (formData.get("from") === "profile") {
    return { ok: true, message: "Your password has been changed." };
  }
  redirect("/account?password=updated");
}

// ---------------------------------------------------------------------------
// Customer accounts
// ---------------------------------------------------------------------------

const ACCOUNT_FIELDS = [
  "accountType",
  "displayName",
  "legalName",
  "taxRegistrationNo",
  "billingEmail",
  "phone",
] as const;

export async function createAccount(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireUserUncached("/onboarding");
  const values = formValues(formData, ACCOUNT_FIELDS);
  const parsed = accountSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("create_customer_account", {
    p_account_type: d.accountType,
    p_display_name: d.displayName,
    p_legal_name: orNull(d.legalName) ?? undefined,
    p_tax_registration_no: orNull(d.taxRegistrationNo) ?? undefined,
    p_billing_email: orNull(d.billingEmail) ?? undefined,
    p_phone: orNull(d.phone) ?? undefined,
  });
  if (error || !id) return { ok: false, message: friendlyError(error), values };

  (await cookies()).set(ACTIVE_ACCOUNT_COOKIE, id, cookieOptions);
  // A full page load, not a redirect: the browser remembers "/account sends you to
  // onboarding" from before the account existed and would follow that again.
  return { ok: true, reloadTo: "/account?welcome=1" };
}

export async function updateAccountDetails(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { account } = await requireAccount();
  const values = formValues(formData, ACCOUNT_FIELDS);
  const parsed = accountSchema.safeParse({ ...values, accountType: account.accountType });
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customer_accounts")
    .update({
      display_name: d.displayName,
      legal_name: orNull(d.legalName),
      tax_registration_no: orNull(d.taxRegistrationNo),
      billing_email: orNull(d.billingEmail),
      phone: orNull(d.phone),
    })
    .eq("id", account.id)
    .select("id");
  if (error) return { ok: false, message: friendlyError(error), values };
  if (!data?.length)
    return { ok: false, message: "Only the account owner can change these details." };
  revalidatePath("/account", "layout");
  return { ok: true, message: "Account details saved." };
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

export async function switchAccount(formData: FormData) {
  const viewer = await requireUserUncached();
  const id = String(formData.get("accountId") ?? "");
  if (viewer.accounts.some((a) => a.id === id)) {
    (await cookies()).set(ACTIVE_ACCOUNT_COOKIE, id, cookieOptions);
  }
  redirect("/account");
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export async function updateProfile(_: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await requireUser("/account/profile");
  const values = formValues(formData, ["fullName", "phone"]);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: orNull(parsed.data.phone) })
    .eq("id", viewer.userId);
  if (error) return { ok: false, message: friendlyError(error), values };
  revalidatePath("/account", "layout");
  return { ok: true, message: "Profile saved." };
}

// ---------------------------------------------------------------------------
// Addresses
// ---------------------------------------------------------------------------

const ADDRESS_FIELDS = [
  "label",
  "recipientName",
  "phone",
  "line1",
  "line2",
  "city",
  "region",
  "postalCode",
  "country",
] as const;

export async function saveAddress(_: ActionState, formData: FormData): Promise<ActionState> {
  const { account } = await requireAccount("/account/addresses");
  const values = formValues(formData, ADDRESS_FIELDS);
  const parsed = addressSchema.safeParse({
    ...values,
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const id = String(formData.get("id") ?? "");

  const row = {
    label: orNull(d.label),
    recipient_name: d.recipientName,
    phone: orNull(d.phone),
    line1: d.line1,
    line2: orNull(d.line2),
    city: d.city,
    region: orNull(d.region),
    postal_code: orNull(d.postalCode),
    country: d.country,
  };

  const supabase = await createClient();
  let addressId = id;
  if (id) {
    const { error } = await supabase.from("addresses").update(row).eq("id", id);
    if (error) return { ok: false, message: friendlyError(error), values };
  } else {
    const { count } = await supabase
      .from("addresses")
      .select("id", { count: "exact", head: true })
      .eq("account_id", account.id);
    const { data, error } = await supabase
      .from("addresses")
      .insert({ ...row, account_id: account.id, is_default: !count })
      .select("id")
      .single();
    if (error || !data) return { ok: false, message: friendlyError(error), values };
    addressId = data.id;
  }
  if (d.isDefault) await makeDefault(account.id, addressId);
  revalidatePath("/account/addresses");
  return { ok: true, message: "Address saved." };
}

async function makeDefault(accountId: string, addressId: string) {
  const supabase = await createClient();
  await supabase
    .from("addresses")
    .update({ is_default: false })
    .eq("account_id", accountId)
    .neq("id", addressId);
  await supabase.from("addresses").update({ is_default: true }).eq("id", addressId);
}

export async function setDefaultAddress(formData: FormData) {
  const { account } = await requireAccount("/account/addresses");
  await makeDefault(account.id, String(formData.get("id")));
  revalidatePath("/account/addresses");
}

export async function deleteAddress(formData: FormData) {
  await requireAccount("/account/addresses");
  const supabase = await createClient();
  await supabase
    .from("addresses")
    .delete()
    .eq("id", String(formData.get("id")));
  revalidatePath("/account/addresses");
}
