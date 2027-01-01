import { z } from "zod";

/**
 * Environment variable schemas. Kept free of `server-only` so they can be unit-tested
 * and used from next.config.ts to fail the build early.
 * Documented in docs/07-environment-and-deployment.md.
 */

const httpUrl = z.url({ protocol: /^https?$/ }).transform((value) => value.replace(/\/+$/, ""));

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: httpUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .trim()
    .min(20, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY looks too short")
    .refine((key) => !key.startsWith("sb_secret_"), {
      message: "a secret key must never be used as the public key",
    }),
  NEXT_PUBLIC_SITE_URL: httpUrl,
  /** Cloudflare Turnstile site key (spam check on the quote and account forms). Optional. */
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().trim().min(1).optional(),
});

export const serverEnvSchema = z.object({
  /** Supabase secret (service-role) key. Server-only; optional until staff invites (Milestone 2). */
  SUPABASE_SECRET_KEY: z
    .string()
    .trim()
    .min(20)
    .refine((key) => !key.startsWith("sb_publishable_"), {
      message: "SUPABASE_SECRET_KEY must be a secret key, not the publishable key",
    })
    .optional(),
  /** Cloudflare Turnstile secret. When unset, the quote form skips the robot check. */
  TURNSTILE_SECRET_KEY: z.string().trim().min(1).optional(),
  /** Resend API key and sender for email notifications. When unset, no email is sent. */
  RESEND_API_KEY: z.string().trim().min(1).optional(),
  EMAIL_FROM: z.string().trim().min(3).optional(),
  /** Where new website quote requests are announced. Falls back to the public contact email. */
  ENQUIRY_NOTIFY_EMAIL: z.email().optional(),
  /**
   * WhatsApp chatbot (Meta WhatsApp Business Platform, Cloud API). The bot runs only when
   * all four are set: a permanent system-user access token, the WhatsApp phone number ID,
   * the Meta app secret (checks that webhooks come from Meta) and a verify token we choose.
   */
  // Lenient on purpose: a mistyped value must not take the whole website down. The bot
  // checks them itself (whatsappConfigured) and stays off until they look right.
  WHATSAPP_ACCESS_TOKEN: z.string().trim().min(1).optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().trim().min(1).optional(),
  WHATSAPP_APP_SECRET: z.string().trim().min(1).optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().trim().min(1).optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/**
 * The website's own address. Uses NEXT_PUBLIC_SITE_URL when set; on Vercel it falls back
 * to the project's production address (VERCEL_PROJECT_PRODUCTION_URL), so a missing
 * setting does not stop the site from building.
 */
export function siteUrlFrom(source: Record<string, string | undefined>): string | undefined {
  const explicit = source.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit;
  const vercel = source.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return vercel ? `https://${vercel.replace(/^https?:\/\//, "")}` : undefined;
}
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
}

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: source.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: source.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined,
  });
  if (!result.success) {
    throw new Error(`Invalid public environment variables:\n${formatIssues(result.error)}`);
  }
  return result.data;
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse({
    SUPABASE_SECRET_KEY: source.SUPABASE_SECRET_KEY || undefined,
    TURNSTILE_SECRET_KEY: source.TURNSTILE_SECRET_KEY || undefined,
    RESEND_API_KEY: source.RESEND_API_KEY || undefined,
    EMAIL_FROM: source.EMAIL_FROM || undefined,
    ENQUIRY_NOTIFY_EMAIL: source.ENQUIRY_NOTIFY_EMAIL || undefined,
    WHATSAPP_ACCESS_TOKEN: source.WHATSAPP_ACCESS_TOKEN || undefined,
    WHATSAPP_PHONE_NUMBER_ID: source.WHATSAPP_PHONE_NUMBER_ID || undefined,
    WHATSAPP_APP_SECRET: source.WHATSAPP_APP_SECRET || undefined,
    WHATSAPP_VERIFY_TOKEN: source.WHATSAPP_VERIFY_TOKEN || undefined,
  });
  if (!result.success) {
    throw new Error(`Invalid server environment variables:\n${formatIssues(result.error)}`);
  }
  return result.data;
}
