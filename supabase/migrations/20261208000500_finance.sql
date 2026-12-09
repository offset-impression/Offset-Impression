-- =============================================================================
-- Offset Impression 360 — 0500 Invoices, payments and balances
-- A receipt upload is NOT a payment: only authorised staff (or a verified
-- gateway webhook running on the server) can confirm a payment.
-- =============================================================================

create table public.invoices (
  id               uuid primary key default gen_random_uuid(),
  number           text unique,
  customer_id      uuid not null references public.customers (id) on delete restrict,
  order_id         uuid references public.orders (id) on delete restrict,
  type             public.invoice_type not null default 'full',
  status           public.invoice_status not null default 'draft',
  currency         char(3) not null default 'PKR',
  subtotal         numeric(14,2) not null default 0,
  discount_amount  numeric(14,2) not null default 0 check (discount_amount >= 0),
  tax_rate         numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  tax_amount       numeric(14,2) not null default 0,
  total            numeric(14,2) not null default 0,
  issue_date       date,
  due_date         date,
  notes            text check (length(notes) <= 5000),   -- visible to customer
  issued_at        timestamptz,
  voided_at        timestamptz,
  void_reason      text check (length(void_reason) <= 1000),
  is_demo          boolean not null default false,
  created_by       uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint invoice_discount_ok check (discount_amount <= subtotal),
  constraint invoice_total_ok check (total >= 0)
);
create index invoices_customer_idx on public.invoices (customer_id, created_at desc);
create index invoices_order_idx on public.invoices (order_id);
create index invoices_status_idx on public.invoices (status);

create table public.invoice_items (
  id           uuid primary key default gen_random_uuid(),
  invoice_id   uuid not null references public.invoices (id) on delete cascade,
  description  text not null check (length(description) between 1 and 500),
  quantity     numeric(14,2) not null check (quantity > 0),
  unit         text not null default 'pcs' check (length(unit) <= 20),
  unit_price   numeric(14,4) not null check (unit_price >= 0),
  line_total   numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  sort_order   integer not null default 0
);
create index invoice_items_invoice_idx on public.invoice_items (invoice_id, sort_order);

create trigger invoices_number before insert on public.invoices
  for each row execute function private.assign_document_number('INV', 'number');
create trigger invoices_updated_at before update on public.invoices
  for each row execute function private.set_updated_at();

create or replace function private.calc_invoice_totals()
returns trigger language plpgsql set search_path = '' as $$
begin
  select coalesce(sum(line_total), 0) into new.subtotal
  from public.invoice_items where invoice_id = new.id;
  new.tax_amount := round((new.subtotal - new.discount_amount) * new.tax_rate / 100, 2);
  new.total := new.subtotal - new.discount_amount + new.tax_amount;
  return new;
end $$;

-- Named so it runs before invoices_guard.
create trigger invoices_calc_totals before insert or update on public.invoices
  for each row execute function private.calc_invoice_totals();

create or replace function private.guard_invoice()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.status <> 'draft' then
    -- Issued invoices are frozen; the only allowed change is voiding with a reason.
    if (to_jsonb(new) - 'status' - 'voided_at' - 'void_reason' - 'updated_at')
       is distinct from (to_jsonb(old) - 'status' - 'voided_at' - 'void_reason' - 'updated_at')
       or (old.status = 'void')
       or (new.status not in ('issued', 'void')) then
      raise exception 'An issued invoice cannot be changed. Void it and create a new one.' using errcode = '42501';
    end if;
    if new.status = 'void' and old.status <> 'void' then
      if new.void_reason is null then
        raise exception 'A reason is required to void an invoice' using errcode = '23514';
      end if;
      if exists (select 1 from public.payments where invoice_id = new.id and status = 'confirmed') then
        raise exception 'This invoice has confirmed payments and cannot be voided' using errcode = '42501';
      end if;
      new.voided_at := now();
    end if;
  end if;

  if new.status = 'issued' and (tg_op = 'INSERT' or old.status = 'draft') then
    if not exists (select 1 from public.invoice_items where invoice_id = new.id) then
      raise exception 'Add at least one line before issuing' using errcode = '23514';
    end if;
    new.issued_at := now();
    new.issue_date := coalesce(new.issue_date, (now() at time zone 'Asia/Karachi')::date);
  end if;
  return new;
end $$;

create trigger invoices_guard before insert or update on public.invoices
  for each row execute function private.guard_invoice();

create or replace function private.invoice_items_changed()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_id uuid := coalesce(new.invoice_id, old.invoice_id);
begin
  if tg_op <> 'DELETE' or exists (select 1 from public.invoices where id = v_id) then
    if (select status from public.invoices where id = v_id) <> 'draft' then
      raise exception 'Lines cannot be changed after the invoice has been issued' using errcode = '42501';
    end if;
    update public.invoices set updated_at = now() where id = v_id;
  end if;
  return null;
end $$;

create trigger invoice_items_refresh after insert or update or delete on public.invoice_items
  for each row execute function private.invoice_items_changed();

-- ---------------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------------
create table public.payments (
  id                 uuid primary key default gen_random_uuid(),
  invoice_id         uuid not null references public.invoices (id) on delete restrict,
  customer_id        uuid not null references public.customers (id) on delete restrict,
  amount             numeric(14,2) not null check (amount > 0),
  currency           char(3) not null,
  method             public.payment_method not null default 'bank_transfer',
  status             public.payment_status not null default 'submitted',
  paid_on            date,
  reference          text check (length(reference) <= 120),       -- bank transaction ID etc.
  customer_note      text check (length(customer_note) <= 1000),
  rejection_reason   text check (length(rejection_reason) <= 1000), -- shown to the customer
  gateway            text check (length(gateway) <= 40),
  gateway_reference  text unique,
  submitted_by       uuid references public.profiles (id) on delete set null default auth.uid(),
  verified_by        uuid references public.profiles (id) on delete set null,
  verified_at        timestamptz,
  is_demo            boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index payments_invoice_idx on public.payments (invoice_id);
create index payments_customer_idx on public.payments (customer_id, created_at desc);
create index payments_status_idx on public.payments (status) where status = 'submitted';

create trigger payments_updated_at before update on public.payments
  for each row execute function private.set_updated_at();

create or replace function private.guard_payment()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_inv public.invoices;
begin
  select * into v_inv from public.invoices where id = new.invoice_id;
  if v_inv.id is null then
    raise exception 'Invoice not found' using errcode = 'P0002';
  end if;
  -- Customer and currency always come from the invoice.
  new.customer_id := v_inv.customer_id;
  new.currency := v_inv.currency;

  if tg_op = 'INSERT' then
    if v_inv.status <> 'issued' then
      raise exception 'Payments can only be made against issued invoices' using errcode = '42501';
    end if;
    if not private.is_service() then
      if not private.is_staff() then
        -- Customers can only submit a payment for verification.
        if new.status <> 'submitted' or new.method = 'gateway' or new.gateway_reference is not null then
          raise exception 'Payments are confirmed by our accounts team' using errcode = '42501';
        end if;
      elsif new.status = 'confirmed' and not private.has_permission('payments.verify') then
        new.status := 'submitted';  -- recorded, but waits for someone who can verify
      end if;
      if new.method = 'gateway' then
        raise exception 'Gateway payments are recorded by the server only' using errcode = '42501';
      end if;
    end if;
    new.submitted_by := coalesce(auth.uid(), new.submitted_by);
    if new.status in ('confirmed', 'rejected') then
      new.verified_by := auth.uid();
      new.verified_at := now();
    else
      new.verified_by := null;
      new.verified_at := null;
    end if;
  else
    if not private.is_service() then
      if old.status <> 'submitted' then
        raise exception 'A verified payment cannot be changed' using errcode = '42501';
      end if;
      if new.status is distinct from old.status and not private.has_permission('payments.verify') then
        raise exception 'You do not have permission to verify payments' using errcode = '42501';
      end if;
      if new.amount is distinct from old.amount and not private.has_permission('payments.verify') then
        raise exception 'You do not have permission to change payment amounts' using errcode = '42501';
      end if;
      if new.gateway_reference is distinct from old.gateway_reference or new.method = 'gateway' then
        raise exception 'Gateway payments are recorded by the server only' using errcode = '42501';
      end if;
    end if;
    if new.status is distinct from old.status then
      if new.status = 'rejected' and new.rejection_reason is null then
        raise exception 'Please give a reason for rejecting this payment' using errcode = '23514';
      end if;
      new.verified_by := auth.uid();
      new.verified_at := now();
    end if;
  end if;
  return new;
end $$;

create trigger payments_guard before insert or update on public.payments
  for each row execute function private.guard_payment();

-- ---------------------------------------------------------------------------
-- Balances (always calculated, never typed in)
-- security_invoker: each person only sees rows that RLS lets them see.
-- ---------------------------------------------------------------------------
create view public.invoice_balances with (security_invoker = true) as
  select
    i.id as invoice_id,
    i.number,
    i.customer_id,
    i.order_id,
    i.type,
    i.currency,
    i.total,
    i.due_date,
    coalesce(sum(p.amount) filter (where p.status = 'confirmed'), 0)::numeric(14,2) as paid,
    coalesce(sum(p.amount) filter (where p.status = 'submitted'), 0)::numeric(14,2) as awaiting_verification,
    (i.total - coalesce(sum(p.amount) filter (where p.status = 'confirmed'), 0))::numeric(14,2) as balance
  from public.invoices i
  left join public.payments p on p.invoice_id = i.id
  where i.status = 'issued'
  group by i.id;

create view public.customer_balances with (security_invoker = true) as
  select
    customer_id,
    currency,
    sum(total)::numeric(14,2)   as invoiced,
    sum(paid)::numeric(14,2)    as paid,
    sum(balance)::numeric(14,2) as outstanding,
    sum(awaiting_verification)::numeric(14,2) as awaiting_verification
  from public.invoice_balances
  group by customer_id, currency;
