import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(320, "Please enter a valid email address.")
  .regex(z.regexes.email, "Please enter a valid email address.");
const phone = z
  .string()
  .trim()
  .max(32)
  .regex(/^\+?[0-9 ()-]{6,32}$/, "Use digits, spaces and + only, e.g. 0300 1234567.");
const optional = (schema: z.ZodString) => schema.optional().or(z.literal(""));
const text = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, `Please keep this under ${max} characters.`);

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
  fullName: text(2, 200, "Please enter your name."),
  phone,
  email,
  password: passwordRule,
});

export const forgotPasswordSchema = z.object({ email });

export const newPasswordSchema = z
  .object({ password: passwordRule, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: "The passwords do not match.",
    path: ["confirm"],
  });

export const accountSchema = z
  .object({
    accountType: z.enum(["individual", "business"], { message: "Please choose one." }),
    displayName: text(1, 200, "Please enter a name."),
    legalName: optional(z.string().trim().max(200)),
    taxRegistrationNo: optional(z.string().trim().max(64)),
    billingEmail: optional(email),
    phone: optional(phone),
  })
  .refine((v) => v.accountType === "individual" || v.displayName.length >= 2, {
    message: "Please enter the business name.",
    path: ["displayName"],
  });

export const profileSchema = z.object({
  fullName: text(2, 200, "Please enter your name."),
  phone: optional(phone),
});

export const addressSchema = z.object({
  label: optional(z.string().trim().max(60)),
  recipientName: text(1, 200, "Please enter who receives deliveries."),
  phone: optional(phone),
  line1: text(1, 200, "Please enter the street address."),
  line2: optional(z.string().trim().max(200)),
  city: text(1, 100, "Please enter the city."),
  region: optional(z.string().trim().max(100)),
  postalCode: optional(z.string().trim().max(20)),
  country: text(2, 100, "Please enter the country."),
  isDefault: z.boolean().default(false),
});

export const staffSchema = z.object({
  email,
  role: z.enum(["admin", "production"], { message: "Please choose a role." }),
});

export const siteSettingsSchema = z.object({
  phone: optional(phone),
  whatsapp: optional(phone),
  email: optional(email),
  address: optional(z.string().trim().max(500)),
  businessHours: optional(z.string().trim().max(200)),
});

/** "" → null for optional database columns. */
export function orNull(value: string | undefined | null) {
  return value ? value : null;
}
