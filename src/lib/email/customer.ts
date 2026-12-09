import "server-only";

import { after } from "next/server";

import { publicEnv } from "@/lib/env/public";
import { sendEmail } from "@/lib/site/email";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Emails every member of a customer account about something they should look at, after the
 * response has been sent (so a slow email service never slows the page). Plain text, no
 * prices or file contents: just what happened and a link to sign in and see it.
 * Does nothing until email is configured (RESEND_API_KEY and EMAIL_FROM).
 */
export function emailAccount(
  supabase: Client,
  accountId: string | null | undefined,
  message: { subject: string; lines: string[]; path: string },
) {
  if (!accountId) return;
  after(async () => {
    const { data: members } = await supabase
      .from("customer_members")
      .select("user_id")
      .eq("account_id", accountId);
    const ids = (members ?? []).map((m) => m.user_id);
    if (!ids.length) return;
    const { data: people } = await supabase.from("profiles").select("email").in("id", ids);
    const to = (people ?? []).map((p) => p.email).filter((e): e is string => Boolean(e));
    if (!to.length) return;
    const link = new URL(message.path, publicEnv.NEXT_PUBLIC_SITE_URL).toString();
    await sendEmail({
      to,
      subject: message.subject,
      text: [
        "Assalam-o-Alaikum,",
        "",
        ...message.lines,
        "",
        `See it here: ${link}`,
        "",
        "Offset Impression",
        "(You get this email because you have an account with us.)",
      ].join("\n"),
    });
  });
}
