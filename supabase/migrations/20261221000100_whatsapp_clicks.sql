-- Taps on the WhatsApp buttons of the public website, so reports can show how many
-- chats the website starts. Written only by the server (service role); staff can read.
create table public.whatsapp_clicks (
  id         bigint generated always as identity primary key,
  page       text not null check (char_length(page) between 1 and 300),
  country    text check (country ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now()
);
create index whatsapp_clicks_created_idx on public.whatsapp_clicks (created_at desc);

alter table public.whatsapp_clicks enable row level security;
revoke all on public.whatsapp_clicks from anon, authenticated;
grant select on public.whatsapp_clicks to authenticated;
create policy "staff: read whatsapp clicks" on public.whatsapp_clicks
  for select to authenticated using (public.is_staff());
