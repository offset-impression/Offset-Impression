import { after } from "next/server";

import { serverEnv } from "@/lib/env/server";
import { validSignature, whatsappConfigured } from "@/features/whatsapp/api";
import { handleWebhook } from "@/features/whatsapp/handler";

/**
 * Meta's WhatsApp webhook (WhatsApp Business Platform, Cloud API).
 * GET: Meta checks the URL once, with our verify token.
 * POST: incoming customer messages and staff replies from the WhatsApp app. The signature
 * is checked against the app secret, Meta gets its 200 at once, and the bot replies after.
 * Until the WHATSAPP_* settings exist this route does nothing (404).
 */

export async function GET(request: Request) {
  if (!whatsappConfigured()) return new Response("Not found", { status: 404 });
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge") ?? "";
  if (
    mode === "subscribe" &&
    token === serverEnv.WHATSAPP_VERIFY_TOKEN &&
    /^[\w-]{1,200}$/.test(challenge)
  ) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  if (!whatsappConfigured()) return new Response("Not found", { status: 404 });
  const raw = await request.text();
  if (raw.length > 1_000_000 || !validSignature(raw, request.headers.get("x-hub-signature-256"))) {
    return new Response("Invalid signature", { status: 401 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  after(async () => {
    try {
      await handleWebhook(payload);
    } catch (error) {
      console.error("WhatsApp webhook failed", error);
    }
  });
  return new Response("OK", { status: 200 });
}
