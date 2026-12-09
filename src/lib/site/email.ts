import "server-only";

import { serverEnv } from "@/lib/env/server";

/**
 * Sends a plain-text transactional email through Resend.
 * Plain text only: customer input is never inserted into HTML.
 * Does nothing (and returns false) until RESEND_API_KEY and EMAIL_FROM are set.
 */
export async function sendEmail({
  to,
  subject,
  text,
  replyTo,
}: {
  to: string | string[];
  subject: string;
  text: string;
  replyTo?: string;
}) {
  const key = serverEnv.RESEND_API_KEY;
  const from = serverEnv.EMAIL_FROM;
  if (!key || !from) {
    console.info(`[email skipped: not configured] ${subject}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        subject: subject.replace(/[\r\n]+/g, " ").slice(0, 200),
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) console.error("Email failed", res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error("Email failed", error);
    return false;
  }
}
