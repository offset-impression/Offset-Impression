"use client";

import { useSyncExternalStore, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

const noop = () => () => {};

/** true once the page's JavaScript has loaded (false in the server HTML). */
function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/**
 * Submit button for forms that run a server action. It stays disabled until the page
 * has loaded, so a quick tap on a slow phone cannot send the form half-ready.
 */
export function SubmitButton({
  children,
  pendingText = "Please wait…",
  disabled,
  ...props
}: ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  const hydrated = useHydrated();
  const off = pending || !hydrated || Boolean(disabled);
  return (
    <Button type="submit" disabled={off} aria-disabled={off} {...props}>
      {pending ? pendingText : children}
    </Button>
  );
}
