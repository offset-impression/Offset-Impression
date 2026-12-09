import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Please enter a valid email address.").max(320);

export const passwordRule = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password.").max(200),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name.").max(200),
  companyName: z.string().trim().max(200).optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a phone or WhatsApp number.")
    .max(40)
    .regex(/^[+0-9 ()-]+$/, "Use digits, spaces and + only."),
  email,
  password: passwordRule,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: passwordRule, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The passwords do not match.", path: ["confirm"] });

export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Only allow redirects to our own pages (prevents open-redirect attacks). */
export function safeNext(value: unknown, fallback = "/account") {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : fallback;
}
