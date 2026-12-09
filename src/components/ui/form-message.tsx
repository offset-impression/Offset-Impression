import type { ActionState } from "@/lib/action";

import { Notice } from "./notice";

/** Shows the overall result of a form action (success or error). */
export function FormMessage({ state, className }: { state: ActionState; className?: string }) {
  if (!state.message) return null;
  return (
    <Notice tone={state.ok ? "ok" : "danger"} className={className}>
      {state.message}
    </Notice>
  );
}

/** aria wiring for an input with a possible error. */
export function errorProps(state: ActionState, name: string) {
  const error = state.fieldErrors?.[name];
  return {
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": error ? `${name}-error` : undefined,
  };
}
