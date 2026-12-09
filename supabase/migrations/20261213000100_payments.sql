-- =============================================================================
-- OFFSET IMPRESSION — Migration 10: payments in the app (M7)
-- * payment_settings: bank-transfer instructions shown to signed-in customers.
-- * Customers may only report bank transfer, cash, cheque or "other" payments.
--   Card and online-gateway payments are recorded by admins or a verified webhook
--   (trusted context), never self-reported. No card data is stored anywhere.
-- * Limits on payment proof files.
-- =============================================================================

create table public.payment_settings (
  id             boolean primary key default true check (id),
  bank_name      text check (char_length(bank_name) <= 200),
  account_title  text check (char_length(account_title) <= 200),
  account_number text check (char_length(account_number) <= 64),
  iban           text check (iban is null or iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9 ]{10,40}$'),
  instructions   text check (char_length(instructions) <= 2000),
  updated_at     timestamptz not null default now()
);
create trigger payment_settings_updated_at before update on public.payment_settings
  for each row execute function public._set_updated_at();
create trigger audit after insert or update or delete on public.payment_settings
  for each row execute function public._audit();
insert into public.payment_settings (id) values (true);

alter table public.payment_settings enable row level security;
create policy "signed in: read payment settings" on public.payment_settings
  for select to authenticated using (true);
create policy "admin: update payment settings" on public.payment_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.payment_settings from anon, authenticated;
grant select, update on public.payment_settings to authenticated;

-- Customer-reported payments: no card / gateway methods. Runs before the main insert
-- trigger (alphabetical order: "payments_a_..." < "payments_before_insert").
create or replace function public._payments_customer_method()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public._is_trusted_context() and not public.is_admin()
     and new.method in ('card', 'online_gateway') then
    raise exception 'card and online payments are confirmed by OFFSET IMPRESSION, not reported here';
  end if;
  return new;
end $$;
create trigger payments_a_customer_method before insert on public.payments
  for each row execute function public._payments_customer_method();
revoke all on function public._payments_customer_method() from public, anon, authenticated;

update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
where id = 'payment-proofs';
