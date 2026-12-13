import type { Inbound } from "./flow";

/**
 * Reading Meta's webhook payloads (WhatsApp Cloud API). Pure, so it is unit-tested.
 * Only the parts the bot uses are typed; everything else is ignored.
 */

export type CustomerMessage = {
  /** WhatsApp message id, used to ignore repeated deliveries. */
  id: string;
  /** The customer's number, digits only (e.g. 923001234567). */
  from: string;
  profileName?: string;
  input: Inbound;
  /** What to keep in the message log. */
  logKind: string;
  logBody?: string;
  /** Set when the chat was opened from a click-to-WhatsApp ad. */
  fromAd?: { headline?: string; sourceId?: string };
};

/** A message staff sent to a customer from the WhatsApp Business app (coexistence). */
export type StaffEcho = { id: string; to: string; logKind: string; logBody?: string };

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const str = (v: unknown) => (typeof v === "string" ? v : undefined);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function readInput(m: Json): { input: Inbound; logKind: string; logBody?: string } {
  const type = str(m.type) ?? "unknown";
  switch (type) {
    case "text": {
      const body = str(obj(m.text).body) ?? "";
      return { input: { kind: "text", text: body }, logKind: "text", logBody: body };
    }
    case "interactive": {
      const i = obj(m.interactive);
      const reply = obj(i.button_reply ?? i.list_reply);
      const id = str(reply.id) ?? "";
      const title = str(reply.title) ?? "";
      return { input: { kind: "choice", id, title }, logKind: "choice", logBody: title };
    }
    case "button": {
      // A quick-reply button on a template message.
      const text = str(obj(m.button).text) ?? "";
      return { input: { kind: "text", text }, logKind: "button", logBody: text };
    }
    case "image":
    case "document": {
      const media = obj(m[type]);
      const mediaId = str(media.id);
      if (!mediaId) return { input: { kind: "other" }, logKind: type };
      const caption = str(media.caption);
      return {
        input: {
          kind: "media",
          mediaId,
          mimeType: str(media.mime_type) ?? "application/octet-stream",
          fileName: str(media.filename),
          caption,
        },
        logKind: type,
        logBody: caption,
      };
    }
    default:
      return { input: { kind: "other" }, logKind: type };
  }
}

/** Customer messages and staff echoes in a webhook payload, for our phone number only. */
export function readWebhook(payload: unknown, phoneNumberId: string) {
  const messages: CustomerMessage[] = [];
  const echoes: StaffEcho[] = [];
  const root = obj(payload);
  if (root.object !== "whatsapp_business_account") return { messages, echoes };

  for (const entry of arr(root.entry)) {
    for (const change of arr(obj(entry).changes)) {
      const c = obj(change);
      const value = obj(c.value);
      if (str(obj(value.metadata).phone_number_id) !== phoneNumberId) continue;

      if (c.field === "messages") {
        const names = new Map<string, string>();
        for (const contact of arr(value.contacts)) {
          const k = obj(contact);
          const waId = str(k.wa_id);
          const name = str(obj(k.profile).name);
          if (waId && name) names.set(waId, name);
        }
        for (const raw of arr(value.messages)) {
          const m = obj(raw);
          const id = str(m.id);
          const from = str(m.from);
          if (!id || !from || !/^\d{6,20}$/.test(from)) continue;
          const referral = obj(m.referral);
          messages.push({
            id,
            from,
            profileName: names.get(from),
            ...readInput(m),
            fromAd:
              Object.keys(referral).length > 0
                ? { headline: str(referral.headline), sourceId: str(referral.source_id) }
                : undefined,
          });
        }
      }

      if (c.field === "smb_message_echoes") {
        for (const raw of arr(value.message_echoes)) {
          const m = obj(raw);
          const id = str(m.id);
          const to = str(m.to);
          if (!id || !to || !/^\d{6,20}$/.test(to)) continue;
          const { logKind, logBody } = readInput(m);
          echoes.push({ id, to, logKind, logBody });
        }
      }
    }
  }
  return { messages, echoes };
}
