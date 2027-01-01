"use client";

import { useState } from "react";

import { Turnstile } from "@/components/site/turnstile";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/action";
import { publicEnv } from "@/lib/env/public";

const siteKey = publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Submit button with the spam check for sign-in, sign-up and password-reset forms.
 * Supabase verifies the token (it works once), so every answer from the server starts a
 * new check. Without a site key this is just the button.
 */
export function CheckedSubmit({
  state,
  children,
  pendingText,
}: {
  state: ActionState;
  children: React.ReactNode;
  pendingText?: string;
}) {
  const [seen, setSeen] = useState(state);
  const [attempt, setAttempt] = useState(0);
  const [token, setToken] = useState<string | undefined>();
  if (seen !== state) {
    setSeen(state);
    setAttempt(attempt + 1);
    setToken(undefined);
  }
  if (!siteKey) return <SubmitButton pendingText={pendingText}>{children}</SubmitButton>;
  return (
    <div className="space-y-4">
      <Turnstile key={attempt} siteKey={siteKey} onToken={setToken} />
      <input type="hidden" name="captchaToken" value={token ?? ""} />
      <SubmitButton pendingText={pendingText} disabled={!token}>
        {children}
      </SubmitButton>
    </div>
  );
}
