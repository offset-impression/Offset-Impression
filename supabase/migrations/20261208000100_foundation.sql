-- =============================================================================
-- OFFSET IMPRESSION — Migration 1: foundation
-- Enums, shared helpers, document numbering, profiles, staff, customer accounts,
-- addresses, catalogue.
--
-- Conventions
--   * Every table has RLS enabled. Policies are named "<who>: <what>".
--   * Functions prefixed with "_" are internal (triggers / helpers) and are not
--     callable by API users unless stated.
--   * "Trusted context" = code running inside a SECURITY DEFINER function of
--     this schema (or service role / migrations), detected by current_user not
--     being one of the API roles. Workflow columns can only change there.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.staff_role as enum ('admin', 'production');
create type public.account_type as enum ('individual', 'business');
create type public.member_role as enum ('owner', 'approver', 'member');

create type public.enquiry_type as enum ('product', 'custom', 'reorder');
create type public.enquiry_status as enum ('submitted', 'under_review', 'quoted', 'closed', 'cancelled');

create type public.quotation_status as enum
  ('draft', 'issued', 'accepted', 'declined', 'expired', 'superseded', 'withdrawn');

create type public.order_status as enum
  ('confirmed', 'in_production', 'quality_check', 'ready_for_dispatch',
   'dispatched', 'delivered', 'completed', 'on_hold', 'cancelled');

create type public.order_event_type as enum
  ('created', 'status_changed', 'artwork_approved', 'artwork_changes_requested',
   'artwork_approval_reset', 'payment_recorded', 'payment_verified', 'payment_rejected',
   'payment_refunded', 'payment_authorized', 'payment_authorization_revoked',
   'shipment_updated', 'note');

create type public.artwork_version_kind as enum ('customer_upload', 'proof');
create type public.approval_decision as enum ('approved', 'changes_requested');

create type public.payment_method as enum
  ('bank_transfer', 'cash', 'cheque', 'card', 'online_gateway', 'other');
create type public.payment_status as enum ('pending_verification', 'verified', 'rejected', 'refunded');
create type public.payment_authorization_basis as enum ('deposit_received', 'paid_in_full', 'credit_terms');

create type public.production_route as enum ('in_house', 'partner');
create type public.job_status as enum ('planned', 'in_progress', 'on_hold', 'completed', 'cancelled');
create type public.qc_result as enum ('pass', 'fail', 'rework');
create type public.shipment_status as enum
  ('preparing', 'dispatched', 'in_transit', 'delivered', 'failed', 'returned');
create type public.delivery_method as enum ('courier', 'company_vehicle', 'customer_pickup', 'other');

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create or replace function public._try_uuid(p text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return p::uuid;
exception when others then
  return null;
end $$;

create or replace function public._set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function public._block_mutation()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception '% on % is not allowed: these records are append-only', tg_op, tg_table_name
    using errcode = '42501';
end $$;

-- True when running inside a SECURITY DEFINER function of this schema, the
-- service role, or a migration — i.e. not directly as an API user.
create or replace function public._is_trusted_context()
returns boolean language sql stable set search_path = '' as $$
  select current_user::text not in ('authenticated', 'anon')
$$;

-- ---------------------------------------------------------------------------
-- Document numbering: PREFIX-YYYY-00001
-- ---------------------------------------------------------------------------
create table public.document_counters (
  prefix     text not null,
  year       int  not null,
  last_value int  not null default 0,
  primary key (prefix, year)
);
alter table public.document_counters enable row level security; -- no policies: internal only

create or replace function public.next_document_number(p_prefix text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_year int := extract(year from (now() at time zone 'utc'))::int;
  v_next int;
begin
  insert into public.document_counters as c (prefix, year, last_value)
  values (p_prefix, v_year, 1)
  on conflict (prefix, year) do update set last_value = c.last_value + 1
  returning c.last_value into v_next;
  return p_prefix || '-' || v_year || '-' || lpad(v_next::text, 5, '0');
end $$;

-- Generic BEFORE INSERT trigger: assigns a number to column tg_argv[1] using prefix tg_argv[0].
create or replace function public._assign_document_number()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if to_jsonb(new) ->> tg_argv[1] is null then
    new := jsonb_populate_record(new, jsonb_build_object(tg_argv[1], public.next_document_number(tg_argv[0])));
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles & staff
-- ---------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '' check (char_length(full_name) <= 200),
  phone      text check (phone is null or phone ~ '^\+?[0-9 ()-]{6,32}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public._set_updated_at();

create table public.staff_members (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       public.staff_role not null,
  is_active  boolean not null default true,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

-- Create a profile row for every new auth user.
create or replace function public._handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'full_name', 200), ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public._handle_new_user();

-- ---------------------------------------------------------------------------
-- Customer accounts (individual or business) and their members
-- ---------------------------------------------------------------------------
create table public.customer_accounts (
  id                     uuid primary key default gen_random_uuid(),
  account_type           public.account_type not null,
  display_name           text not null check (char_length(btrim(display_name)) between 1 and 200),
  legal_name             text check (char_length(legal_name) <= 200),
  tax_registration_no    text check (char_length(tax_registration_no) <= 64),
  billing_email          text check (billing_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone                  text check (phone is null or phone ~ '^\+?[0-9 ()-]{6,32}$'),
  credit_terms_approved  boolean not null default false, -- admin-controlled
  is_active              boolean not null default true,  -- admin-controlled
  created_by             uuid references auth.users (id),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create trigger customer_accounts_updated_at before update on public.customer_accounts
  for each row execute function public._set_updated_at();

create table public.customer_members (
  account_id uuid not null references public.customer_accounts (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (account_id, user_id)
);
create index customer_members_user_idx on public.customer_members (user_id);

-- ---------------------------------------------------------------------------
-- Authorization helpers (used by RLS policies). SECURITY DEFINER so they can
-- read membership tables without recursive RLS evaluation.
-- ---------------------------------------------------------------------------
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff_members s
    where s.user_id = auth.uid() and s.is_active)
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff_members s
    where s.user_id = auth.uid() and s.is_active and s.role = 'admin')
$$;

create or replace function public.is_account_member(p_account_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.customer_members m
    join public.customer_accounts a on a.id = m.account_id
    where m.account_id = p_account_id and m.user_id = auth.uid() and a.is_active)
$$;

create or replace function public.is_account_approver(p_account_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.customer_members m
    join public.customer_accounts a on a.id = m.account_id
    where m.account_id = p_account_id and m.user_id = auth.uid() and a.is_active
      and m.role in ('owner', 'approver'))
$$;

-- Admin-controlled columns on customer_accounts.
create or replace function public._customer_accounts_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public._is_trusted_context() and not public.is_admin()
     and (new.credit_terms_approved is distinct from old.credit_terms_approved
          or new.is_active is distinct from old.is_active
          or new.account_type is distinct from old.account_type) then
    raise exception 'only OFFSET IMPRESSION admins can change account type, status or credit terms'
      using errcode = '42501';
  end if;
  return new;
end $$;
create trigger customer_accounts_guard before update on public.customer_accounts
  for each row execute function public._customer_accounts_guard();

-- RPC: create a customer account with the caller as owner.
create or replace function public.create_customer_account(
  p_account_type        public.account_type,
  p_display_name        text,
  p_legal_name          text default null,
  p_tax_registration_no text default null,
  p_billing_email       text default null,
  p_phone               text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_account_type = 'individual' and exists (
       select 1 from public.customer_members m
       join public.customer_accounts a on a.id = m.account_id
       where m.user_id = v_uid and a.account_type = 'individual') then
    raise exception 'you already have a personal account';
  end if;

  insert into public.customer_accounts
    (account_type, display_name, legal_name, tax_registration_no, billing_email, phone, created_by)
  values
    (p_account_type, btrim(p_display_name), nullif(btrim(p_legal_name), ''),
     nullif(btrim(p_tax_registration_no), ''), nullif(btrim(p_billing_email), ''),
     nullif(btrim(p_phone), ''), v_uid)
  returning id into v_id;

  insert into public.customer_members (account_id, user_id, role) values (v_id, v_uid, 'owner');
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- Addresses
-- ---------------------------------------------------------------------------
create table public.addresses (
  id             uuid primary key default gen_random_uuid(),
  account_id     uuid not null references public.customer_accounts (id) on delete cascade,
  label          text check (char_length(label) <= 60),
  recipient_name text not null check (char_length(btrim(recipient_name)) between 1 and 200),
  phone          text check (phone is null or phone ~ '^\+?[0-9 ()-]{6,32}$'),
  line1          text not null check (char_length(btrim(line1)) between 1 and 200),
  line2          text check (char_length(line2) <= 200),
  city           text not null check (char_length(btrim(city)) between 1 and 100),
  region         text check (char_length(region) <= 100),
  postal_code    text check (char_length(postal_code) <= 20),
  country        text not null check (char_length(btrim(country)) between 2 and 100),
  is_default     boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index addresses_account_idx on public.addresses (account_id);
create unique index addresses_one_default_idx on public.addresses (account_id) where is_default;
create trigger addresses_updated_at before update on public.addresses
  for each row execute function public._set_updated_at();

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.service_categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  description text check (char_length(description) <= 4000),
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger service_categories_updated_at before update on public.service_categories
  for each row execute function public._set_updated_at();

create table public.products (
  id               uuid primary key default gen_random_uuid(),
  category_id      uuid not null references public.service_categories (id),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null check (char_length(btrim(name)) between 1 and 160),
  summary          text check (char_length(summary) <= 500),
  description      text check (char_length(description) <= 20000),
  image_paths      text[] not null default '{}',     -- paths in the public "catalogue" bucket
  -- Enquiry form definition: JSON array of field objects. See docs/03-database-schema.md §5.
  enquiry_form     jsonb not null default '[]' check (jsonb_typeof(enquiry_form) = 'array'),
  requires_artwork boolean not null default true,
  is_active        boolean not null default false,  -- published only when an admin activates it
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create trigger products_updated_at before update on public.products
  for each row execute function public._set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.staff_members      enable row level security;
alter table public.customer_accounts  enable row level security;
alter table public.customer_members   enable row level security;
alter table public.addresses          enable row level security;
alter table public.service_categories enable row level security;
alter table public.products           enable row level security;

-- profiles
create policy "self or staff: read profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or public.is_staff());
create policy "self: update profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- staff_members
create policy "self or admin: read staff" on public.staff_members
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "admin: manage staff" on public.staff_members
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- customer_accounts (insert only via create_customer_account)
create policy "member or staff: read account" on public.customer_accounts
  for select to authenticated using (public.is_account_member(id) or public.is_staff());
create policy "owner or admin: update account" on public.customer_accounts
  for update to authenticated
  using (public.is_admin() or exists (
    select 1 from public.customer_members m
    where m.account_id = customer_accounts.id and m.user_id = (select auth.uid()) and m.role = 'owner'))
  with check (public.is_admin() or public.is_account_member(id));

-- customer_members (managed by admins in the MVP)
create policy "member or staff: read members" on public.customer_members
  for select to authenticated using (public.is_account_member(account_id) or public.is_staff());
create policy "admin: manage members" on public.customer_members
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- addresses
create policy "member or staff: read addresses" on public.addresses
  for select to authenticated using (public.is_account_member(account_id) or public.is_staff());
create policy "member: add address" on public.addresses
  for insert to authenticated with check (public.is_account_member(account_id));
create policy "member: update address" on public.addresses
  for update to authenticated using (public.is_account_member(account_id))
  with check (public.is_account_member(account_id));
create policy "member: delete address" on public.addresses
  for delete to authenticated using (public.is_account_member(account_id));

-- catalogue: public reads active rows; staff read all; admins write
create policy "public: read active categories" on public.service_categories
  for select to anon, authenticated using (is_active or public.is_staff());
create policy "admin: manage categories" on public.service_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public: read active products" on public.products
  for select to anon, authenticated
  using ((is_active and exists (select 1 from public.service_categories c
                                where c.id = products.category_id and c.is_active))
         or public.is_staff());
create policy "admin: manage products" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
