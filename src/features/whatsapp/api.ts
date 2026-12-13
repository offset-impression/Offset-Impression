import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { serverEnv } from "@/lib/env/server";

import type { Outbound } from "./flow";

const GRAPH = "https://graph.facebook.com/v24.0";

/** The bot only runs once all four WhatsApp settings are in place and look right. */
export function whatsappConfigured() {
  const e = serverEnv;
  const ok =
    (e.WHATSAPP_ACCESS_TOKEN?.length ?? 0) >= 20 &&
    /^\d{5,30}$/.test(e.WHATSAPP_PHONE_NUMBER_ID ?? "") &&
    (e.WHATSAPP_APP_SECRET?.length ?? 0) >= 16 &&
    (e.WHATSAPP_VERIFY_TOKEN?.length ?? 0) >= 16;
  if (!ok && (e.WHATSAPP_ACCESS_TOKEN || e.WHATSAPP_PHONE_NUMBER_ID)) {
    console.warn("WhatsApp bot is off: one of the WHATSAPP_* settings is missing or malformed");
  }
  return ok;
}

/**
 * True when the request really comes from Meta: the X-Hub-Signature-256 header is an
 * HMAC-SHA256 of the raw body with the app secret.
 */
export function validSignature(rawBody: string, header: string | null) {
  const secret = serverEnv.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(
    createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"),
    "utf8",
  );
  const given = Buffer.from(header.slice("sha256=".length), "utf8");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** The Cloud API body for one of the bot's messages. */
export function toPayload(to: string, m: Outbound) {
  const base = { messaging_product: "whatsapp", recipient_type: "individual", to };
  switch (m.kind) {
    case "text":
      return { ...base, type: "text", text: { body: cut(m.text, 4096), preview_url: false } };
    case "buttons":
      return {
        ...base,
        type: "interactive",
        interactive: {
          type: "button",
          body: { text: cut(m.text, 1024) },
          action: {
            buttons: m.buttons.slice(0, 3).map((b) => ({
              type: "reply",
              reply: { id: b.id, title: cut(b.title, 20) },
            })),
          },
        },
      };
    case "list":
      return {
        ...base,
        type: "interactive",
        interactive: {
          type: "list",
          body: { text: cut(m.text, 1024) },
          action: {
            button: cut(m.button, 20),
            sections: [
              {
                title: "Offset Impression",
                rows: m.rows.slice(0, 10).map((r) => ({
                  id: r.id,
                  title: cut(r.title, 24),
                  ...(r.description ? { description: cut(r.description, 72) } : {}),
                })),
              },
            ],
          },
        },
      };
  }
}

/** Sends the bot's messages in order. Returns the WhatsApp message ids that were sent. */
export async function sendMessages(to: string, messages: Outbound[]) {
  const sent: string[] = [];
  for (const m of messages) {
    const res = await fetch(`${GRAPH}/${serverEnv.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serverEnv.WHATSAPP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(toPayload(to, m)),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error("WhatsApp send failed", res.status, await res.text());
      break;
    }
    const json = (await res.json()) as { messages?: { id: string }[] };
    if (json.messages?.[0]?.id) sent.push(json.messages[0].id);
  }
  return sent;
}

/** Downloads a photo or file the customer sent (WhatsApp keeps media for a limited time). */
export async function downloadMedia(mediaId: string) {
  const auth = { Authorization: `Bearer ${serverEnv.WHATSAPP_ACCESS_TOKEN}` };
  const meta = await fetch(`${GRAPH}/${encodeURIComponent(mediaId)}`, {
    headers: auth,
    signal: AbortSignal.timeout(10000),
  });
  if (!meta.ok) throw new Error(`media lookup failed: ${meta.status}`);
  const { url, mime_type } = (await meta.json()) as { url: string; mime_type: string };
  const file = await fetch(url, { headers: auth, signal: AbortSignal.timeout(30000) });
  if (!file.ok) throw new Error(`media download failed: ${file.status}`);
  return { bytes: new Uint8Array(await file.arrayBuffer()), mimeType: mime_type };
}
