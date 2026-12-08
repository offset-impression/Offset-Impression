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
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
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
  });
  if (!result.success) {
    throw new Error(`Invalid public environment variables:\n${formatIssues(result.error)}`);
  }
  return result.data;
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse({
    SUPABASE_SECRET_KEY: source.SUPABASE_SECRET_KEY || undefined,
  });
  if (!result.success) {
    throw new Error(`Invalid server environment variables:\n${formatIssues(result.error)}`);
  }
  return result.data;
}
