import type { z } from "zod";

/** Result of every server action used with useActionState. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Values to put back into the form after an error (never passwords). */
  values?: Record<string, string>;
  /** Where the browser should go with a full page load (when its cached pages are now wrong). */
  reloadTo?: string;
};

export const IDLE: ActionState = {};

export function formValues(formData: FormData, keys: readonly string[]) {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "").trim()])) as Record<
    string,
    string
  >;
}

export function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    out[key] ??= issue.message;
  }
  return out;
}

export function invalid(error: z.ZodError, values?: Record<string, string>): ActionState {
  return {
    ok: false,
    message: "Please check the highlighted fields.",
    fieldErrors: zodErrors(error),
    values,
  };
}

/** Only allow redirects to our own pages (prevents open redirects). */
export function safeNext(value: unknown, fallback = "/account") {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\")
    ? value
    : fallback;
}
