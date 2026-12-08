-- =============================================================================
-- OFFSET IMPRESSION — Migration 3: fulfilment
-- Payments and payment authorization, production job cards, quality checks,
-- shipments, and the order status machine.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------------
create table public.payments (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders (id),
  account_id         uuid not null references public.customer_accounts (id), -- copied from order by trigger
  amount             numeric(14,2) not null check (amount > 0),
  currency           char(3) not null,
  method             public.payment_method not null,
  reference          text check (char_length(reference) <= 120),
  paid_on            date,
  status             public.payment_status not null default 'pending_verification',
  proof_storage_path text,  -- bucket "payment-proofs": {account_id}/{order_id}/...
  customer_note      text check (char_length(customer_note) <= 2000),
  rejection_reason   text check (char_length(rejection_reason) <= 2000),
  recorded_by        uuid references auth.users (id) default auth.uid(),
  verified_by        uuid references auth.users (id),
  verified_at        timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create index payments_status_idx on public.payments (status, created_at);
create trigger payments_updated_at before update on public.payments
  for each row execute function public._set_updated_at();
create trigger payments_no_delete before delete on public.payments
  for each row execute function public._block_mutation();

create or replace function public._payments_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = new.order_id;
  if not found then
    raise exception 'order not found';
  end if;
  if o.status = 'cancelled' then
    raise exception 'payments cannot be recorded against a cancelled order';
  end if;
  new.account_id := o.account_id;  -- RLS WITH CHECK then verifies the caller belongs to it
  new.currency := coalesce(new.currency, o.currency);
  if new.currency <> o.currency then
    raise exception 'payment currency must be % (the order currency)', o.currency;
  end if;

  if auth.uid() is not null and not public.is_admin() then
    -- customer-reported payment: always starts unverified
    new.status := 'pending_verification';
    new.verified_by := null;
    new.verified_at := null;
    new.rejection_reason := null;
  elsif new.status = 'verified' then
    new.verified_by := coalesce(auth.uid(), new.verified_by);
    new.verified_at := now();
  elsif new.status not in ('pending_verification', 'verified') then
    raise exception 'a new payment must be pending verification or verified';
  end if;

  if new.proof_storage_path is not null then
    if new.proof_storage_path not like (o.account_id::text || '/' || o.id::text || '/%') then
      raise exception 'proof path must start with %/%/', o.account_id, o.id;
    end if;
    if not exists (select 1 from storage.objects so
                   where so.bucket_id = 'payment-proofs' and so.name = new.proof_storage_path) then
      raise exception 'uploaded proof not found in storage';
    end if;
  end if;

  new.recorded_by := coalesce(auth.uid(), new.recorded_by);
  return new;
end $$;
create trigger payments_before_insert before insert on public.payments
  for each row execute function public._payments_before_insert();

create or replace function public._payments_before_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.order_id, new.account_id, new.amount, new.currency, new.recorded_by, new.created_at)
     is distinct from
     (old.order_id, old.account_id, old.amount, old.currency, old.recorded_by, old.created_at) then
    raise exception 'payment amount, currency and order cannot be changed; reject it and record a new one';
  end if;
  if new.status is distinct from old.status then
    if old.status = 'pending_verification' and new.status = 'verified' then
      new.verified_by := coalesce(auth.uid(), new.verified_by);
      new.verified_at := now();
    elsif old.status = 'pending_verification' and new.status = 'rejected' then
      if coalesce(btrim(new.rejection_reason), '') = '' then
        raise exception 'a rejection reason is required';
      end if;
    elsif old.status = 'verified' and new.status = 'refunded' then
      null;
    else
      raise exception 'invalid payment status change: % -> %', old.status, new.status;
    end if;
  end if;
  return new;
end $$;
create trigger payments_before_update before update on public.payments
  for each row execute function public._payments_before_update();

create or replace function public._payments_after_write()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_type public.order_event_type;
  v_msg  text;
begin
  if tg_op = 'INSERT' then
    v_type := case when new.status = 'verified' then 'payment_verified' else 'payment_recorded' end;
    v_msg := format('Payment of %s %s (%s) %s.', new.currency, new.amount, replace(new.method::text, '_', ' '),
                    case when new.status = 'verified' then 'received and verified' else 'reported; awaiting verification' end);
  elsif new.status is distinct from old.status then
    v_type := case new.status when 'verified' then 'payment_verified'
                              when 'rejected' then 'payment_rejected'
                              when 'refunded' then 'payment_refunded' end;
    v_msg := format('Payment of %s %s %s.%s', new.currency, new.amount, new.status,
                    coalesce(' Reason: ' || new.rejection_reason, ''));
  else
    return null;
  end if;
  insert into public.order_events (order_id, event_type, message, actor_id)
  values (new.order_id, v_type, v_msg, auth.uid());
  return null;
end $$;
create trigger payments_after_write after insert or update on public.payments
  for each row execute function public._payments_after_write();

-- Admin authorizes payment for production.
create or replace function public.authorize_order_payment(
  p_order_id uuid,
  p_basis    public.payment_authorization_basis,
  p_note     text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  o        public.orders;
  v_paid   numeric(14,2);
  v_credit boolean;
begin
  if not public.is_admin() then
    raise exception 'only admins can authorize payment' using errcode = '42501';
  end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order not found';
  end if;
  if o.status not in ('confirmed', 'on_hold') then
    raise exception 'payment can only be authorized before production (status: %)', o.status;
  end if;
  if o.payment_authorized_at is not null then
    raise exception 'payment is already authorized for this order';
  end if;

  select coalesce(sum(amount), 0) into v_paid
  from public.payments where order_id = o.id and status = 'verified';

  if p_basis = 'deposit_received' then
    if v_paid <= 0 or v_paid < o.deposit_required_amount then
      raise exception 'verified payments (% %) do not cover the required deposit (% %)',
        o.currency, v_paid, o.currency, o.deposit_required_amount;
    end if;
  elsif p_basis = 'paid_in_full' then
    if v_paid < o.total then
      raise exception 'verified payments (% %) do not cover the order total (% %)',
        o.currency, v_paid, o.currency, o.total;
    end if;
  elsif p_basis = 'credit_terms' then
    select credit_terms_approved into v_credit from public.customer_accounts where id = o.account_id;
    if not v_credit then
      raise exception 'this customer account is not approved for credit terms';
    end if;
    if coalesce(btrim(p_note), '') = '' then
      raise exception 'a note is required when authorizing on credit terms';
    end if;
  end if;

  update public.orders
  set payment_authorized_at = now(), payment_authorization_basis = p_basis,
      payment_authorized_by = auth.uid()
  where id = o.id;

  insert into public.order_events (order_id, event_type, message, actor_id)
  values (o.id, 'payment_authorized',
          case p_basis when 'deposit_received' then 'Deposit received. Payment confirmed for production.'
                       when 'paid_in_full' then 'Payment received in full.'
                       else 'Payment confirmed under agreed credit terms.' end,
          auth.uid());
  if coalesce(btrim(p_note), '') <> '' then
    insert into public.internal_notes (entity_type, entity_id, body, author_id)
    values ('order', o.id, 'Payment authorization (' || p_basis || '): ' || btrim(p_note), auth.uid());
  end if;
end $$;

create or replace function public.revoke_payment_authorization(p_order_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
begin
  if not public.is_admin() then
    raise exception 'only admins can revoke payment authorization' using errcode = '42501';
  end if;
  if coalesce(btrim(p_reason), '') = '' then
    raise exception 'a reason is required';
  end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order not found';
  end if;
  if o.status not in ('confirmed', 'on_hold') or o.payment_authorized_at is null then
    raise exception 'there is no revocable payment authorization on this order';
  end if;
  update public.orders
  set payment_authorized_at = null, payment_authorization_basis = null, payment_authorized_by = null
  where id = o.id;
  insert into public.order_events (order_id, event_type, message, actor_id)
  values (o.id, 'payment_authorization_revoked', 'Payment confirmation withdrawn: ' || btrim(p_reason), auth.uid());
end $$;

-- ---------------------------------------------------------------------------
-- Production job cards (staff only)
-- ---------------------------------------------------------------------------
create table public.production_jobs (
  id                 uuid primary key default gen_random_uuid(),
  job_number         text not null unique,
  order_id           uuid not null references public.orders (id),
  order_item_id      uuid not null references public.order_items (id),
  status             public.job_status not null default 'planned',
  route              public.production_route not null default 'in_house',
  partner_id         uuid references public.production_partners (id),
  artwork_version_id uuid references public.artwork_versions (id),  -- pinned when the job starts
  quantity           numeric(14,3) check (quantity > 0),
  instructions       text check (char_length(instructions) <= 10000),
  planned_start      date,
  planned_due        date check (planned_due is null or planned_start is null or planned_due >= planned_start),
  assigned_to        uuid references auth.users (id),
  started_at         timestamptz,
  completed_at       timestamptz,
  created_by         uuid references auth.users (id) default auth.uid(),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint production_jobs_route_partner
    check ((route = 'partner' and partner_id is not null) or (route = 'in_house' and partner_id is null))
);
create index production_jobs_order_idx on public.production_jobs (order_id);
create index production_jobs_status_idx on public.production_jobs (status, planned_due);
create trigger production_jobs_number before insert on public.production_jobs
  for each row execute function public._assign_document_number('JOB', 'job_number');
create trigger production_jobs_updated_at before update on public.production_jobs
  for each row execute function public._set_updated_at();
create trigger production_jobs_no_delete before delete on public.production_jobs
  for each row execute function public._block_mutation();

create or replace function public._production_jobs_before_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  o    public.orders;
  item public.order_items;
begin
  select * into o from public.orders where id = new.order_id;
  select * into item from public.order_items where id = new.order_item_id;
  if item.order_id is distinct from new.order_id then
    raise exception 'the order item does not belong to this order';
  end if;

  if tg_op = 'INSERT' then
    if o.status in ('dispatched', 'delivered', 'completed', 'cancelled') then
      raise exception 'cannot add production jobs to an order that is %', o.status;
    end if;
    if new.status <> 'planned' then
      raise exception 'new production jobs start as planned';
    end if;
    new.started_at := null;
    new.completed_at := null;
    new.artwork_version_id := null;
    return new;
  end if;

  if (new.job_number, new.order_id, new.order_item_id, new.created_by, new.created_at)
     is distinct from (old.job_number, old.order_id, old.order_item_id, old.created_by, old.created_at) then
    raise exception 'job number, order and order item cannot be changed';
  end if;
  if new.artwork_version_id is distinct from old.artwork_version_id and new.status = old.status then
    raise exception 'the artwork on a job card is pinned automatically when the job starts';
  end if;

  if new.status is distinct from old.status then
    if not (
         (old.status = 'planned'     and new.status in ('in_progress', 'on_hold', 'cancelled'))
      or (old.status = 'in_progress' and new.status in ('on_hold', 'completed', 'cancelled'))
      or (old.status = 'on_hold'     and new.status in ('in_progress', 'cancelled'))
      or (old.status = 'completed'   and new.status = 'in_progress')  -- rework after QC
    ) then
      raise exception 'invalid job status change: % -> %', old.status, new.status;
    end if;

    if new.status = 'in_progress' then
      -- BR-5: no production before artwork approval and payment authorization
      if o.status <> 'in_production' then
        raise exception 'job cannot start: order % is %, not in production (approval and payment authorization are required first)',
          o.order_number, o.status;
      end if;
      if item.requires_artwork and item.approved_artwork_version_id is null then
        raise exception 'job cannot start: artwork for this item is not approved';
      end if;
      new.artwork_version_id := item.approved_artwork_version_id;
      new.started_at := coalesce(new.started_at, now());
      new.completed_at := null;
    elsif new.status = 'completed' then
      new.completed_at := now();
    end if;
  end if;
  return new;
end $$;
create trigger production_jobs_before_write before insert or update on public.production_jobs
  for each row execute function public._production_jobs_before_write();

-- ---------------------------------------------------------------------------
-- Quality checks (append-only, staff only)
-- ---------------------------------------------------------------------------
create table public.quality_checks (
  id                 uuid primary key default gen_random_uuid(),
  seq                bigint generated always as identity unique,  -- strict order of inspections
  production_job_id  uuid not null references public.production_jobs (id),
  result             public.qc_result not null,
  checklist          jsonb not null default '[]' check (jsonb_typeof(checklist) = 'array'),
  quantity_inspected numeric(14,3) check (quantity_inspected >= 0),
  quantity_rejected  numeric(14,3) check (quantity_rejected >= 0),
  notes              text check (char_length(notes) <= 5000),
  inspected_by       uuid references auth.users (id) default auth.uid(),
  inspected_at       timestamptz not null default now(),
  constraint quality_checks_quantities check (quantity_rejected is null or quantity_inspected is null
                                              or quantity_rejected <= quantity_inspected),
  constraint quality_checks_notes_on_failure check (result = 'pass' or coalesce(char_length(btrim(notes)), 0) > 0)
);
create index quality_checks_job_idx on public.quality_checks (production_job_id, inspected_at);
create trigger quality_checks_append_only before update or delete on public.quality_checks
  for each row execute function public._block_mutation();

create table public.quality_check_photos (
  id               uuid primary key default gen_random_uuid(),
  quality_check_id uuid not null references public.quality_checks (id),
  storage_path     text not null unique,  -- bucket "qc-photos": {production_job_id}/...
  created_at       timestamptz not null default now()
);
create trigger quality_check_photos_append_only before update or delete on public.quality_check_photos
  for each row execute function public._block_mutation();

create or replace function public._quality_checks_before_insert()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_status public.job_status;
begin
  select status into v_status from public.production_jobs where id = new.production_job_id;
  if v_status is distinct from 'completed' then
    raise exception 'quality checks are recorded on completed jobs (job is %)', v_status;
  end if;
  new.inspected_by := coalesce(auth.uid(), new.inspected_by);
  new.inspected_at := clock_timestamp();
  return new;
end $$;
create trigger quality_checks_before_insert before insert on public.quality_checks
  for each row execute function public._quality_checks_before_insert();

-- ---------------------------------------------------------------------------
-- Shipments (customer-visible)
-- ---------------------------------------------------------------------------
create table public.shipments (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders (id),
  status             public.shipment_status not null default 'preparing',
  method             public.delivery_method not null,
  carrier_name       text check (char_length(carrier_name) <= 120),
  tracking_reference text check (char_length(tracking_reference) <= 120),
  tracking_url       text check (tracking_url ~ '^https://[^\s]+$' and char_length(tracking_url) <= 500),
  dispatched_at      timestamptz,
  delivered_at       timestamptz,
  received_by_name   text check (char_length(received_by_name) <= 200),
  proof_storage_path text,  -- bucket "delivery-proofs": {account_id}/{shipment_id}/...
  customer_note      text check (char_length(customer_note) <= 2000),
  created_by         uuid references auth.users (id) default auth.uid(),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index shipments_order_idx on public.shipments (order_id);
create trigger shipments_updated_at before update on public.shipments
  for each row execute function public._set_updated_at();
create trigger shipments_no_delete before delete on public.shipments
  for each row execute function public._block_mutation();

create or replace function public._shipments_before_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = new.order_id;
  if tg_op = 'INSERT' then
    if o.status not in ('ready_for_dispatch', 'dispatched') then
      raise exception 'shipments can be created once the order is ready for dispatch (order is %)', o.status;
    end if;
    if new.status <> 'preparing' then
      raise exception 'new shipments start as preparing';
    end if;
  else
    if new.order_id <> old.order_id then
      raise exception 'a shipment cannot move to another order';
    end if;
    if new.status is distinct from old.status then
      if not (
           (old.status = 'preparing'  and new.status in ('dispatched', 'failed'))
        or (old.status = 'dispatched' and new.status in ('in_transit', 'delivered', 'failed', 'returned'))
        or (old.status = 'in_transit' and new.status in ('delivered', 'failed', 'returned'))
        or (old.status = 'failed'     and new.status = 'dispatched')
      ) then
        raise exception 'invalid shipment status change: % -> %', old.status, new.status;
      end if;
      if new.status = 'dispatched' then new.dispatched_at := now(); end if;
      if new.status = 'delivered'  then new.delivered_at := coalesce(new.delivered_at, now()); end if;
    end if;
  end if;
  if new.proof_storage_path is not null
     and new.proof_storage_path not like (o.account_id::text || '/' || new.id::text || '/%') then
    raise exception 'delivery proof path must start with %/%/', o.account_id, new.id;
  end if;
  return new;
end $$;
create trigger shipments_before_write before insert or update on public.shipments
  for each row execute function public._shipments_before_write();

create or replace function public._shipments_after_write()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return null;
  end if;
  insert into public.order_events (order_id, event_type, message, actor_id)
  values (new.order_id, 'shipment_updated',
          concat_ws(' · ',
            'Shipment ' || replace(new.status::text, '_', ' '),
            nullif(new.carrier_name, ''),
            'Tracking: ' || nullif(new.tracking_reference, ''),
            nullif(new.customer_note, '')),
          auth.uid());
  return null;
end $$;
create trigger shipments_after_write after insert or update on public.shipments
  for each row execute function public._shipments_after_write();

-- ---------------------------------------------------------------------------
-- Order status machine
-- ---------------------------------------------------------------------------
create or replace function public._orders_status_machine()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_ok boolean;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  -- Allowed transitions
  if old.status = 'on_hold' then
    v_ok := new.status = old.status_before_hold or new.status = 'cancelled';
  else
    v_ok := case old.status
      when 'confirmed'          then new.status in ('in_production', 'on_hold', 'cancelled')
      when 'in_production'      then new.status in ('quality_check', 'on_hold', 'cancelled')
      when 'quality_check'      then new.status in ('in_production', 'ready_for_dispatch', 'on_hold', 'cancelled')
      when 'ready_for_dispatch' then new.status in ('dispatched', 'on_hold', 'cancelled')
      when 'dispatched'         then new.status = 'delivered'
      when 'delivered'          then new.status = 'completed'
      else false end;
  end if;
  if not v_ok then
    raise exception 'invalid order status change: % -> %', old.status, new.status;
  end if;

  -- Gates
  if new.status = 'in_production' then
    if new.artwork_approved_at is null then
      raise exception 'production gate: artwork has not been approved for every item';
    end if;
    if new.payment_authorized_at is null then
      raise exception 'production gate: payment has not been authorized';
    end if;
  elsif new.status = 'quality_check' then
    if not exists (select 1 from public.production_jobs j where j.order_id = new.id and j.status <> 'cancelled')
       or exists (select 1 from public.production_jobs j where j.order_id = new.id
                  and j.status not in ('completed', 'cancelled')) then
      raise exception 'all production jobs must be completed before quality check';
    end if;
  elsif new.status = 'ready_for_dispatch' then
    -- every order item needs a completed job whose latest QC is a pass
    if exists (
      select 1 from public.order_items i
      where i.order_id = new.id
        and not exists (
          select 1 from public.production_jobs j
          where j.order_item_id = i.id and j.status = 'completed'
            and (select qc.result from public.quality_checks qc
                 where qc.production_job_id = j.id
                 order by qc.seq desc limit 1) = 'pass')) then
      raise exception 'every item needs a completed job with a passed quality check before dispatch';
    end if;
  elsif new.status = 'dispatched' then
    if not exists (select 1 from public.shipments s where s.order_id = new.id
                   and s.status in ('dispatched', 'in_transit', 'delivered')) then
      raise exception 'record a dispatched shipment first';
    end if;
  elsif new.status = 'delivered' then
    if not exists (select 1 from public.shipments s where s.order_id = new.id and s.status = 'delivered')
       or exists (select 1 from public.shipments s where s.order_id = new.id
                  and s.status in ('preparing', 'dispatched', 'in_transit')) then
      raise exception 'all shipments must be delivered (or closed) first';
    end if;
  elsif new.status = 'cancelled' then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'only admins can cancel orders' using errcode = '42501';
    end if;
  end if;

  -- Hold bookkeeping
  if new.status = 'on_hold' then
    new.status_before_hold := old.status;
  else
    new.status_before_hold := null;
  end if;
  return new;
end $$;
create trigger orders_b_status_machine before update of status on public.orders
  for each row execute function public._orders_status_machine();

create or replace function public._orders_after_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.order_events (order_id, event_type, from_status, to_status, message, actor_id)
  values (new.id, 'status_changed', old.status, new.status,
          nullif(current_setting('offset.transition_note', true), ''), auth.uid());
  perform set_config('offset.transition_note', '', true);
  return null;
end $$;
create trigger orders_after_status_change after update of status on public.orders
  for each row when (old.status is distinct from new.status)
  execute function public._orders_after_status_change();

-- RPC: the only way to change an order's status.
create or replace function public.transition_order_status(
  p_order_id uuid,
  p_to       public.order_status,
  p_note     text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'only OFFSET IMPRESSION staff can change order status' using errcode = '42501';
  end if;
  if p_to = 'cancelled' and not public.is_admin() then
    raise exception 'only admins can cancel orders' using errcode = '42501';
  end if;
  if p_to in ('cancelled', 'on_hold') and coalesce(btrim(p_note), '') = '' then
    raise exception 'a customer-facing note is required to % an order',
      case p_to when 'cancelled' then 'cancel' else 'hold' end;
  end if;
  perform set_config('offset.transition_note', coalesce(left(btrim(p_note), 2000), ''), true);
  update public.orders set status = p_to where id = p_order_id;
  if not found then
    raise exception 'order not found';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.payments             enable row level security;
alter table public.production_jobs      enable row level security;
alter table public.quality_checks       enable row level security;
alter table public.quality_check_photos enable row level security;
alter table public.shipments            enable row level security;

create policy "member or staff: read payments" on public.payments
  for select to authenticated using (public.is_account_member(account_id) or public.is_staff());
create policy "member: report payment" on public.payments
  for insert to authenticated
  with check (public.is_account_member(account_id) and status = 'pending_verification');
create policy "admin: record payment" on public.payments
  for insert to authenticated with check (public.is_admin());
create policy "admin: verify payment" on public.payments
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "staff: read jobs" on public.production_jobs
  for select to authenticated using (public.is_staff());
create policy "staff: create jobs" on public.production_jobs
  for insert to authenticated with check (public.is_staff());
create policy "staff: update jobs" on public.production_jobs
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "staff: read QC" on public.quality_checks
  for select to authenticated using (public.is_staff());
create policy "staff: record QC" on public.quality_checks
  for insert to authenticated with check (public.is_staff());
create policy "staff: read QC photos" on public.quality_check_photos
  for select to authenticated using (public.is_staff());
create policy "staff: add QC photos" on public.quality_check_photos
  for insert to authenticated with check (public.is_staff());

create policy "member or staff: read shipments" on public.shipments
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = shipments.order_id
                 and (public.is_account_member(o.account_id) or public.is_staff())));
create policy "staff: create shipments" on public.shipments
  for insert to authenticated with check (public.is_staff());
create policy "staff: update shipments" on public.shipments
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
