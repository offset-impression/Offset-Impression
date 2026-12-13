import "server-only";

import { publicEnv } from "@/lib/env/public";
import { serverEnv } from "@/lib/env/server";
import { getCompanyProfile } from "@/lib/site/company";
import { sendEmail } from "@/lib/site/email";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";

import { downloadMedia, sendMessages } from "./api";
import {
  PRODUCTS,
  advance,
  doneMessage,
  failedMessage,
  initialState,
  summarise,
  type Answers,
  type Outbound,
  type State,
  type Step,
} from "./flow";
import { readWebhook, type CustomerMessage, type StaffEcho } from "./webhook";

/** After staff reply from the WhatsApp app, the bot stays out of that chat this long. */
const PAUSE_MS = 24 * 60 * 60 * 1000;
/** A customer who comes back this long after finishing starts a new enquiry. */
const NEW_ENQUIRY_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

type Db = ReturnType<typeof createAdminClient>;

export async function handleWebhook(payload: unknown) {
  const { messages, echoes } = readWebhook(payload, serverEnv.WHATSAPP_PHONE_NUMBER_ID ?? "");
  if (messages.length === 0 && echoes.length === 0) return;
  const db = createAdminClient();
  for (const echo of echoes) await handleEcho(db, echo);
  for (const message of messages) await handleMessage(db, message);
}

/** Logs a message once. False when Meta has already delivered it (webhooks can repeat). */
async function logOnce(
  db: Db,
  row: {
    wa_message_id: string;
    wa_id: string;
    direction: "in" | "staff";
    kind: string;
    body?: string;
  },
) {
  const { error } = await db
    .from("whatsapp_messages")
    .insert({ ...row, body: row.body?.slice(0, 4096) ?? null });
  if (error?.code === "23505") return false;
  if (error) console.error("whatsapp log failed", error);
  return true;
}

/** Staff replied from the WhatsApp Business app: the bot steps aside for that customer. */
async function handleEcho(db: Db, echo: StaffEcho) {
  const fresh = await logOnce(db, {
    wa_message_id: echo.id,
    wa_id: echo.to,
    direction: "staff",
    kind: echo.logKind,
    body: echo.logBody,
  });
  if (!fresh) return;
  const pausedUntil = new Date(Date.now() + PAUSE_MS).toISOString();
  const { data } = await db
    .from("whatsapp_conversations")
    .select("wa_id")
    .eq("wa_id", echo.to)
    .maybeSingle();
  if (data) {
    await db
      .from("whatsapp_conversations")
      .update({ paused_until: pausedUntil })
      .eq("wa_id", echo.to);
  } else {
    // Staff started this chat themselves: the bot never joins in.
    await db
      .from("whatsapp_conversations")
      .insert({ wa_id: echo.to, step: "handoff", paused_until: pausedUntil });
  }
}

async function handleMessage(db: Db, m: CustomerMessage) {
  const fresh = await logOnce(db, {
    wa_message_id: m.id,
    wa_id: m.from,
    direction: "in",
    kind: m.logKind,
    body: m.logBody,
  });
  if (!fresh) return;

  const now = Date.now();
  const { data: conv } = await db
    .from("whatsapp_conversations")
    .select("step, answers, paused_until, last_inbound_at, quote_request_id")
    .eq("wa_id", m.from)
    .maybeSingle();

  let state: State = conv
    ? { step: conv.step as Step, answers: (conv.answers ?? {}) as Answers }
    : initialState();
  let quoteRequestId = conv?.quote_request_id ?? null;
  const finished = state.step === "done" || state.step === "handoff";
  const lastSeen = conv?.last_inbound_at ? Date.parse(conv.last_inbound_at) : 0;
  if (finished && now - lastSeen > NEW_ENQUIRY_AFTER_MS) {
    state = initialState();
    quoteRequestId = null;
  }

  const paused = conv?.paused_until ? Date.parse(conv.paused_until) > now : false;
  if (paused) {
    await db
      .from("whatsapp_conversations")
      .update({ last_inbound_at: new Date(now).toISOString(), profile_name: m.profileName ?? null })
      .eq("wa_id", m.from);
    return;
  }

  const result = advance(state, m.input, { profileName: m.profileName });
  let out: Outbound[] = result.out;
  if (result.submit) {
    const saved = await saveLead(db, m.from, result.state.answers, m.profileName);
    if (saved) {
      quoteRequestId = saved.id;
      out = doneMessage(result.state.answers.name ?? "", saved.requestNumber);
    } else {
      out = failedMessage;
    }
  }

  await db.from("whatsapp_conversations").upsert({
    wa_id: m.from,
    profile_name: m.profileName?.slice(0, 200) ?? null,
    step: result.state.step,
    answers: result.state.answers as unknown as NonNullable<Json>,
    last_inbound_at: new Date(now).toISOString(),
    quote_request_id: quoteRequestId,
  });

  if (out.length === 0) return;
  const sentIds = await sendMessages(m.from, out);
  if (sentIds.length > 0) {
    await db.from("whatsapp_messages").insert(
      sentIds.map((id, i) => ({
        wa_message_id: id,
        wa_id: m.from,
        direction: "bot",
        kind: out[i]?.kind ?? "text",
        body: (out[i]?.text ?? "").slice(0, 4096),
      })),
    );
  }
}

const EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/zip": "zip",
};

/** Stores the answers as a quote request (lead source WhatsApp), attaches photos, emails staff. */
async function saveLead(db: Db, waId: string, answers: Answers, profileName?: string) {
  const product = answers.product ? PRODUCTS[answers.product] : PRODUCTS.other;
  const specs = summarise(answers);
  const name = (answers.name ?? profileName ?? "WhatsApp customer").trim().slice(0, 200);
  const phone = `+${waId}`;
  const chatLink = `https://wa.me/${waId}`;

  const { data: rows, error } = await db.rpc("submit_quote_request", {
    p_request_type: product.requestType,
    p_quantity: answers.quantity ?? 1,
    p_contact_name: name.length >= 2 ? name : "WhatsApp customer",
    p_phone: phone,
    p_specifications: specs,
    p_notes: `From the WhatsApp chatbot. Reply on WhatsApp: ${chatLink}`,
    p_lead_source: "whatsapp",
  });
  const row = rows?.[0];
  if (error || !row) {
    console.error("whatsapp lead: submit_quote_request failed", error);
    return null;
  }

  // Photos and files: copied from WhatsApp into the request's own folder.
  let attached = 0;
  for (const [i, media] of (answers.media ?? []).entries()) {
    try {
      const file = await downloadMedia(media.mediaId);
      const ext =
        media.fileName?.match(/\.([A-Za-z0-9]{1,5})$/)?.[1]?.toLowerCase() ??
        EXTENSION[file.mimeType] ??
        "bin";
      const path = `${row.id}/${crypto.randomUUID().slice(0, 8)}-whatsapp-${i + 1}.${ext}`;
      const { error: upErr } = await db.storage
        .from("quote-request-files")
        .upload(path, file.bytes, { contentType: file.mimeType, upsert: false });
      if (upErr) throw upErr;
      attached++;
    } catch (e) {
      console.error("whatsapp lead: file copy failed", e);
    }
  }

  const company = await getCompanyProfile();
  const to = serverEnv.ENQUIRY_NOTIFY_EMAIL ?? company.email;
  if (to) {
    await sendEmail({
      to,
      subject: `New WhatsApp lead ${row.request_number}: ${specs.Item ?? "enquiry"}`,
      text: [
        "New lead from the WhatsApp chatbot.",
        "",
        `Name: ${name}`,
        `WhatsApp: ${phone}`,
        `Open the chat: ${chatLink}`,
        "",
        `Reference: ${row.request_number}`,
        `Quantity: ${(answers.quantity ?? 1).toLocaleString("en-PK")}`,
        ...Object.entries(specs).map(([k, v]) => `${k}: ${v}`),
        attached ? `Photos/files: ${attached} attached (see the dashboard)` : "Photos/files: none",
        "",
        `Dashboard: ${publicEnv.NEXT_PUBLIC_SITE_URL}/admin/quote-requests/${row.id}`,
      ].join("\n"),
    });
  }
  return { id: row.id, requestNumber: row.request_number };
}
