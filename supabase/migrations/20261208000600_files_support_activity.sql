-- =============================================================================
-- Offset Impression 360 — 0600 Files, support, notifications, activity log
-- =============================================================================

-- Files attached to an enquiry, quotation, order or payment (e.g. artwork, receipts).
create table public.attachments (
  id            uuid primary key default gen_random_uuid(),
  customer_id   uuid references public.customers (id) on delete cascade,
  enquiry_id    uuid references public.enquiries (id) on delete cascade,
  quotation_id  uuid references public.quotations (id) on delete cascade,
  order_id      uuid references public.orders (id) on delete cascade,
  payment_id    uuid references public.payments (id) on delete cascade,
  bucket        text not null check (bucket in ('enquiry-files', 'customer-uploads', 'payment-receipts', 'internal-files', 'order-files')),
  storage_path  text not null check (length(storage_path) <= 500),
  file_name     text not null check (length(file_name) between 1 and 255),
  mime_type     text not null check (length(mime_type) <= 120),
  size_bytes    bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  visibility    public.attachment_visibility not null default 'customer',
  uploaded_by   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  unique (bucket, storage_path),
  constraint attachment_has_parent check (num_nonnulls(enquiry_id, quotation_id, order_id, payment_id) >= 1)
);
create index attachments_enquiry_idx on public.attachments (enquiry_id);
create index attachments_order_idx on public.attachments (order_id);
create index attachments_payment_idx on public.attachments (payment_id);
create index attachments_customer_idx on public.attachments (customer_id);

-- Proofs and final files shared with the customer (artwork approval lives here).
create table public.customer_files (
  id                   uuid primary key default gen_random_uuid(),
  customer_id          uuid not null references public.customers (id) on delete cascade,
  order_id             uuid references public.orders (id) on delete set null,
  title                text not null check (length(title) between 1 and 200),
  storage_path         text not null unique check (length(storage_path) <= 500),
  file_name            text not null check (length(file_name) between 1 and 255),
  mime_type            text not null,
  size_bytes           bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  kind                 text not null default 'proof' check (kind in ('proof', 'final', 'other')),
  customer_approved_at timestamptz,
  customer_comment     text check (length(customer_comment) <= 2000),
  uploaded_by          uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at           timestamptz not null default now()
);
create index customer_files_customer_idx on public.customer_files (customer_id, created_at desc);
create index customer_files_order_idx on public.customer_files (order_id);

-- Customer approves (or comments on) a proof.
create or replace function public.respond_to_proof(p_file_id uuid, p_approve boolean, p_comment text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.customer_files
     set customer_approved_at = case when p_approve then now() else null end,
         customer_comment = left(nullif(trim(p_comment), ''), 2000)
   where id = p_file_id
     and customer_id = private.my_customer_id()
     and kind = 'proof'
     and customer_approved_at is null;
  if not found then
    raise exception 'File not found or already approved' using errcode = 'P0002';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Support
-- ---------------------------------------------------------------------------
create table public.support_requests (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers (id) on delete cascade,
  order_id     uuid references public.orders (id) on delete set null,
  subject      text not null check (length(subject) between 1 and 200),
  status       public.support_status not null default 'open',
  created_by   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index support_requests_customer_idx on public.support_requests (customer_id, created_at desc);
create index support_requests_status_idx on public.support_requests (status);

create table public.support_messages (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references public.support_requests (id) on delete cascade,
  author_id   uuid references public.profiles (id) on delete set null default auth.uid(),
  from_staff  boolean not null default false,
  body        text not null check (length(body) between 1 and 5000),
  created_at  timestamptz not null default now()
);
create index support_messages_request_idx on public.support_messages (request_id, created_at);

create trigger support_requests_updated_at before update on public.support_requests
  for each row execute function private.set_updated_at();

-- from_staff is decided by the database, never by the browser.
create or replace function private.stamp_support_message()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_service() then
    new.author_id := auth.uid();
    new.from_staff := private.is_staff();
  end if;
  return new;
end $$;

create trigger support_messages_stamp before insert on public.support_messages
  for each row execute function private.stamp_support_message();

-- A new message re-opens the request (customer) or marks it answered (staff).
create or replace function private.bump_support_request()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.support_requests
     set status = case when new.from_staff then 'answered' else 'open' end::public.support_status
   where id = new.request_id and status <> 'closed';
  return null;
end $$;

create trigger support_messages_bump after insert on public.support_messages
  for each row execute function private.bump_support_request();

-- ---------------------------------------------------------------------------
-- In-app notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id            uuid primary key default gen_random_uuid(),
  recipient_id  uuid not null references public.profiles (id) on delete cascade,
  title         text not null check (length(title) <= 200),
  body          text check (length(body) <= 1000),
  link          text check (link ~ '^/'),   -- internal links only
  read_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index notifications_unread_idx on public.notifications (recipient_id) where read_at is null;

-- ---------------------------------------------------------------------------
-- Activity log (append-only)
-- ---------------------------------------------------------------------------
create table public.activity_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  actor_role  text not null default current_user,
  action      text not null,
  entity      text not null,
  entity_id   text,
  details     jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index activity_log_entity_idx on public.activity_log (entity, entity_id, created_at desc);
create index activity_log_created_idx on public.activity_log (created_at desc);

create or replace function private.log_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_old     jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new     jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_changes jsonb := '{}';
  v_key     text;
begin
  if tg_op = 'UPDATE' then
    for v_key in select jsonb_object_keys(v_new) loop
      if v_key not in ('updated_at') and (v_new -> v_key) is distinct from (v_old -> v_key) then
        v_changes := v_changes || jsonb_build_object(v_key, jsonb_build_object('from', v_old -> v_key, 'to', v_new -> v_key));
      end if;
    end loop;
    if v_changes = '{}' then
      return null;
    end if;
  end if;

  insert into public.activity_log (actor_id, actor_role, action, entity, entity_id, details)
  values (
    auth.uid(),
    coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
             nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
             session_user),
    lower(tg_op),
    tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'profile_id', v_old ->> 'profile_id',
             v_new ->> 'role_id', v_old ->> 'role_id'),
    case tg_op when 'UPDATE' then v_changes when 'INSERT' then v_new else v_old end
  );
  return null;
end $$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'company_settings', 'customers', 'products', 'enquiries', 'quotations', 'quotation_items',
    'orders', 'order_items', 'invoices', 'invoice_items', 'payments',
    'roles', 'role_permissions', 'staff_roles', 'profiles', 'customer_files'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function private.log_activity()', t || '_activity', t);
  end loop;
end $$;
