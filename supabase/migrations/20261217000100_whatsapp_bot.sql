-- WhatsApp chatbot (Meta WhatsApp Business Platform, Cloud API).
--
--   whatsapp_conversations  one row per customer number: where they are in the bot's
--                           questions, their answers so far, and whether the bot is paused
--                           because staff are chatting with them from the WhatsApp app.
--   whatsapp_messages       a log of what came in and what the bot sent (also used to
--                           ignore Meta's repeated deliveries of the same message).
--
-- Written only by the signature-checked webhook (src/app/api/whatsapp/webhook) with the
-- secret key, the one exception to AD-6 (docs/02-architecture.md). Staff can read both.
-- Leads the bot collects are stored as ordinary quote requests (lead_source 'whatsapp').

create table public.whatsapp_conversations (
  wa_id             text primary key check (wa_id ~ '^[0-9]{6,20}$'),
  profile_name      text check (char_length(profile_name) <= 200),
  step              text not null default 'start' check (char_length(step) <= 40),
  answers           jsonb not null default '{}' check (jsonb_typeof(answers) = 'object'),
  quote_request_id  uuid references public.quote_requests (id) on delete set null,
  paused_until      timestamptz,
  last_inbound_at   timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger whatsapp_conversations_updated_at before update on public.whatsapp_conversations
  for each row execute function public._set_updated_at();

create table public.whatsapp_messages (
  id             bigint generated always as identity primary key,
  wa_message_id  text unique check (char_length(wa_message_id) <= 200),
  wa_id          text not null check (char_length(wa_id) <= 20),
  direction      text not null check (direction in ('in', 'bot', 'staff')),
  kind           text not null check (char_length(kind) <= 40),
  body           text check (char_length(body) <= 4096),
  created_at     timestamptz not null default now()
);
create index whatsapp_messages_wa_id_idx on public.whatsapp_messages (wa_id, created_at desc);

alter table public.whatsapp_conversations enable row level security;
alter table public.whatsapp_messages enable row level security;
create policy "staff: read whatsapp conversations" on public.whatsapp_conversations
  for select to authenticated using (public.is_staff());
create policy "staff: read whatsapp messages" on public.whatsapp_messages
  for select to authenticated using (public.is_staff());

revoke all on public.whatsapp_conversations, public.whatsapp_messages from anon, authenticated;
grant select on public.whatsapp_conversations, public.whatsapp_messages to authenticated;
