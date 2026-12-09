-- =============================================================================
-- Offset Impression 360 — 0100 Foundation
-- Shared helpers, enums, document numbering, company settings.
-- =============================================================================

-- Helper functions live in a schema that the public Data API does not expose.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.profile_kind as enum ('customer', 'staff');
create type public.product_sourcing as enum ('in_house', 'partner');
create type public.enquiry_product_type as enum (
  'garment_labels', 'hang_tags', 'packaging_box', 'perfume_packaging',
  'pharma_packaging', 'other'
);
create type public.enquiry_status as enum (
  'new', 'in_review', 'awaiting_customer', 'quoted', 'won', 'lost', 'spam'
);
create type public.quotation_status as enum (
  'draft', 'pending_approval', 'sent', 'accepted', 'rejected', 'expired', 'cancelled'
);
create type public.order_status as enum (
  'awaiting_advance', 'confirmed', 'artwork_approval', 'in_production',
  'quality_check', 'ready_for_dispatch', 'dispatched', 'delivered',
  'completed', 'on_hold', 'cancelled'
);
create type public.invoice_type as enum ('advance', 'final', 'full');
create type public.invoice_status as enum ('draft', 'issued', 'void');
create type public.payment_method as enum ('bank_transfer', 'cash', 'cheque', 'gateway', 'other');
create type public.payment_status as enum ('submitted', 'confirmed', 'rejected');
create type public.attachment_visibility as enum ('customer', 'internal');
create type public.support_status as enum ('open', 'answered', 'closed');

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- True when the current statement is run by a trusted server role
-- (service role key, migrations, or a SECURITY DEFINER function owned by postgres).
create or replace function private.is_service()
returns boolean language sql stable set search_path = '' as $$
  select current_user in ('service_role', 'postgres', 'supabase_admin')
$$;

-- ---------------------------------------------------------------------------
-- Document numbering: OI-<TYPE>-<YY>-<0001>, unique and gap-tolerant.
-- ---------------------------------------------------------------------------
create table public.document_sequences (
  doc_type   text    not null,
  year       integer not null,
  last_value integer not null default 0,
  primary key (doc_type, year)
);

create or replace function private.next_document_number(p_doc_type text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_year  integer := extract(year from (now() at time zone 'Asia/Karachi'))::integer;
  v_value integer;
begin
  insert into public.document_sequences as s (doc_type, year, last_value)
  values (p_doc_type, v_year, 1)
  on conflict (doc_type, year) do update set last_value = s.last_value + 1
  returning s.last_value into v_value;

  return format('OI-%s-%s-%s', p_doc_type, lpad((v_year % 100)::text, 2, '0'),
                lpad(v_value::text, 4, '0'));
end $$;
revoke all on function private.next_document_number(text) from public;

-- Trigger: fill the document number column (passed as TG_ARGV[1]) when empty.
create or replace function private.assign_document_number()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_col text := tg_argv[1];
  v_num text;
begin
  if (to_jsonb(new) ->> v_col) is null then
    v_num := private.next_document_number(tg_argv[0]);
    new := jsonb_populate_record(new, jsonb_build_object(v_col, v_num));
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Company settings (exactly one row)
-- ---------------------------------------------------------------------------
create table public.company_settings (
  id                       boolean primary key default true check (id),
  business_name            text not null default 'Offset Impression',
  legal_name               text,
  address                  text,
  city                     text default 'Karachi',
  country_code             char(2) not null default 'PK',
  phone                    text,
  whatsapp                 text,
  email                    text,
  website                  text default 'https://offsetimpression.com',
  ntn                      text,
  strn                     text,
  bank_name                text,
  bank_account_title       text,
  bank_account_number      text,
  bank_iban                text,
  raast_id                 text,
  default_currency         char(3) not null default 'PKR',
  default_tax_rate         numeric(5,2) not null default 0 check (default_tax_rate between 0 and 100),
  quotation_validity_days  integer not null default 15 check (quotation_validity_days between 1 and 365),
  advance_percent          numeric(5,2) check (advance_percent between 0 and 100),
  discount_approval_percent numeric(5,2) not null default 5 check (discount_approval_percent between 0 and 100),
  quotation_terms          text,
  invoice_terms            text,
  updated_at               timestamptz not null default now(),
  updated_by               uuid
);
insert into public.company_settings (id) values (true);

create trigger company_settings_updated_at before update on public.company_settings
  for each row execute function private.set_updated_at();

-- Safe subset for the public website (no bank or tax details).
create view public.public_company_profile as
  select business_name, address, city, country_code, phone, whatsapp, email, website
  from public.company_settings;
