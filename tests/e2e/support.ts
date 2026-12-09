/**
 * Helpers for end-to-end tests that need real users. They talk to the LOCAL Supabase
 * stack only, using the local development keys written to .env.local by
 * `npm run env:local`. Never point these at staging or production.
 */
import { readFileSync } from "node:fs";

function localEnv() {
  const env: Record<string, string> = {};
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2];
  }
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
    throw new Error("These helpers only run against the local Supabase stack.");
  }
  return { url, secret: env.SUPABASE_SECRET_KEY };
}

export const MAILPIT = "http://127.0.0.1:54324";
export const PASSWORD = "printing2026";

export function uniqueEmail(tag: string) {
  return `e2e-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function admin(path: string, init: RequestInit) {
  const { url, secret } = localEnv();
  const res = await fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: secret,
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`${path}: ${res.status} ${body}`);
  return body ? JSON.parse(body) : null;
}

/** A confirmed user who can sign in straight away. */
export async function createUser(email: string, fullName = "Test Person") {
  const user = await admin("/auth/v1/admin/users", {
    method: "POST",
    body: JSON.stringify({
      email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    }),
  });
  return user.id as string;
}

export async function makeStaff(userId: string, role: "admin" | "production") {
  await admin("/rest/v1/staff_members", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ user_id: userId, role }),
  });
}

/** The newest link in the newest email sent to this address (polls Mailpit). */
export async function latestEmailLink(
  to: string,
  pattern = /https?:\/\/[^"'\s<]+\/auth\/v1\/verify\?[^"'\s<]+/,
) {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages } = (await res.json()) as { messages: { ID: string }[] };
    if (messages?.length) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`)).json()) as {
        HTML: string;
        Text: string;
      };
      const match = (msg.HTML || msg.Text).match(pattern);
      if (match) return match[0].replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email with a link arrived for ${to}`);
}

/** Read rows through the local REST API with the local secret key (checks only). */
export async function restSelect<T = Record<string, unknown>>(path: string): Promise<T[]> {
  return (await admin(`/rest/v1/${path}`, { method: "GET" })) as T[];
}
