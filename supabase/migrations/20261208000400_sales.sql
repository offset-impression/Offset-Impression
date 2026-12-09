-- =============================================================================
-- Offset Impression 360 — 0400 Enquiries, quotations and orders
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Enquiries (quote requests)
-- ---------------------------------------------------------------------------
create table public.enquiries (
  id             uuid primary key default gen_random_uuid(),
  reference      text unique,
  customer_id    uuid references public.customers (id) on delete set null,
  submitted_by   uuid references public.profiles (id) on delete set null,
  contact_name   text not null check (length(contact_name) between 1 and 200),
  company_name   text check (length(company_name) <= 200),
  email          text check (length(email) <= 320),
  phone          text not null check (length(phone) between 5 and 40),
  city           text check (length(city) <= 100),
  country_code   char(2) not null default 'PK',
  product_type   public.enquiry_product_type not null,
  product_id     uuid references public.products (id) on delete set null,
  quantity       integer check (quantity > 0),
  specs          jsonb not null default '{}' check (jsonb_typeof(specs) = 'object' and octet_length(specs::text) <= 20000),
  deadline       date,
  delivery_city  text check (length(delivery_city) <= 100),
  notes          text check (length(notes) <= 5000),
  status         public.enquiry_status not null default 'new',
  assigned_to    uuid references public.profiles (id) on delete set null,
  source         text not null default 'website' check (source in ('website', 'portal', 'whatsapp', 'phone', 'walk_in', 'email', 'other')),
  is_demo        boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index enquiries_status_idx on public.enquiries (status, created_at desc);
create index enquiries_customer_idx on public.enquiries (customer_id);
create index enquiries_assigned_idx on public.enquiries (assigned_to);

create trigger enquiries_number before insert on public.enquiries
  for each row execute function private.assign_document_number('ENQ', 'reference');
create trigger enquiries_updated_at before update on public.enquiries
  for each row execute function private.set_updated_at();

-- Staff-only notes
create table public.enquiry_notes (
  id          uuid primary key default gen_random_uuid(),
  enquiry_id  uuid not null references public.enquiries (id) on delete cascade,
  body        text not null check (length(body) between 1 and 5000),
  author_id   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index enquiry_notes_enquiry_idx on public.enquiry_notes (enquiry_id, created_at);

-- ---------------------------------------------------------------------------
-- Quotations
-- ---------------------------------------------------------------------------
create table public.quotations (
  id                      uuid primary key default gen_random_uuid(),
  number                  text unique,
  customer_id             uuid not null references public.customers (id) on delete restrict,
  enquiry_id              uuid references public.enquiries (id) on delete set null,
  status                  public.quotation_status not null default 'draft',
  currency                char(3) not null default 'PKR',
  subtotal                numeric(14,2) not null default 0,
  discount_amount         numeric(14,2) not null default 0 check (discount_amount >= 0),
  tax_rate                numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  tax_amount              numeric(14,2) not null default 0,
  total                   numeric(14,2) not null default 0,
  valid_until             date,
  notes_to_customer       text check (length(notes_to_customer) <= 5000),
  terms                   text check (length(terms) <= 10000),
  requires_approval       boolean not null default false,
  approved_by             uuid references public.profiles (id) on delete set null,
  approved_at             timestamptz,
  sent_at                 timestamptz,
  responded_at            timestamptz,
  customer_response_note  text check (length(customer_response_note) <= 2000),
  is_demo                 boolean not null default false,
  created_by              uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  constraint discount_not_above_subtotal check (discount_amount <= subtotal),
  constraint total_not_negative check (total >= 0)
);
create index quotations_customer_idx on public.quotations (customer_id, created_at desc);
create index quotations_status_idx on public.quotations (status);
create index quotations_enquiry_idx on public.quotations (enquiry_id);

create table public.quotation_items (
  id            uuid primary key default gen_random_uuid(),
  quotation_id  uuid not null references public.quotations (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  description   text not null check (length(description) between 1 and 500),
  specs         text check (length(specs) <= 3000),
  quantity      numeric(14,2) not null check (quantity > 0),
  unit          text not null default 'pcs' check (length(unit) <= 20),
  unit_price    numeric(14,4) not null check (unit_price >= 0),
  line_total    numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  sort_order    integer not null default 0
);
create index quotation_items_quotation_idx on public.quotation_items (quotation_id, sort_order);

create trigger quotations_number before insert on public.quotations
  for each row execute function private.assign_document_number('Q', 'number');
create trigger quotations_updated_at before update on public.quotations
  for each row execute function private.set_updated_at();

-- Totals are always calculated by the database from the line items.
create or replace function private.calc_quotation_totals()
returns trigger language plpgsql set search_path = '' as $$
begin
  select coalesce(sum(line_total), 0) into new.subtotal
  from public.quotation_items where quotation_id = new.id;
  new.tax_amount := round((new.subtotal - new.discount_amount) * new.tax_rate / 100, 2);
  new.total := new.subtotal - new.discount_amount + new.tax_amount;
  return new;
end $$;

-- Named so it runs before quotations_guard (triggers fire in name order).
create trigger quotations_calc_totals before insert or update on public.quotations
  for each row execute function private.calc_quotation_totals();

-- Workflow rules for quotations.
create or replace function private.guard_quotation()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_editable constant public.quotation_status[] := array['draft', 'pending_approval']::public.quotation_status[];
begin
  if tg_op = 'UPDATE' then
    -- Once sent, the commercial content is frozen (create a new quotation instead).
    if not (old.status = any (v_editable)) and (
         new.customer_id is distinct from old.customer_id
      or new.currency is distinct from old.currency
      or new.discount_amount is distinct from old.discount_amount
      or new.tax_rate is distinct from old.tax_rate
      or new.terms is distinct from old.terms) then
      raise exception 'A quotation cannot be changed after it has been sent' using errcode = '42501';
    end if;

    -- Approval can only be given by someone with approval rights.
    if new.approved_by is distinct from old.approved_by then
      if not (private.is_service() or private.has_permission('quotations.approve')) then
        raise exception 'You do not have permission to approve quotations' using errcode = '42501';
      end if;
      new.approved_at := case when new.approved_by is null then null else now() end;
    end if;

    -- Changing the price after approval cancels the approval.
    if old.approved_by is not null and new.approved_by is not distinct from old.approved_by
       and new.total is distinct from old.total then
      new.approved_by := null;
      new.approved_at := null;
    end if;

    -- Accept / reject only happens through respond_to_quotation().
    if new.status in ('accepted', 'rejected') and new.status is distinct from old.status
       and not private.is_service() then
      raise exception 'Only the customer can accept or reject a quotation' using errcode = '42501';
    end if;
  end if;

  if new.status = 'sent' and (tg_op = 'INSERT' or old.status <> 'sent') then
    if new.total <= 0 and not exists (select 1 from public.quotation_items where quotation_id = new.id) then
      raise exception 'Add at least one line before sending' using errcode = '23514';
    end if;
    if new.requires_approval and new.approved_by is null then
      raise exception 'This quotation needs owner approval before it is sent' using errcode = '42501';
    end if;
    new.sent_at := now();
  end if;
  return new;
end $$;

create trigger quotations_guard before insert or update on public.quotations
  for each row execute function private.guard_quotation();

-- Items can only change while the quotation is a draft; any change refreshes totals.
create or replace function private.quotation_items_changed()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_id uuid := coalesce(new.quotation_id, old.quotation_id);
begin
  if tg_op <> 'DELETE' or exists (select 1 from public.quotations where id = v_id) then
    if (select status from public.quotations where id = v_id) not in ('draft', 'pending_approval') then
      raise exception 'Lines cannot be changed after the quotation has been sent' using errcode = '42501';
    end if;
    update public.quotations set updated_at = now() where id = v_id;
  end if;
  return null;
end $$;

create trigger quotation_items_refresh after insert or update or delete on public.quotation_items
  for each row execute function private.quotation_items_changed();

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create table public.orders (
  id                   uuid primary key default gen_random_uuid(),
  number               text unique,
  customer_id          uuid not null references public.customers (id) on delete restrict,
  quotation_id         uuid unique references public.quotations (id) on delete restrict,
  status               public.order_status not null default 'awaiting_advance',
  currency             char(3) not null default 'PKR',
  expected_delivery    date,
  delivery_address_id  uuid references public.addresses (id) on delete set null,
  delivery_notes       text check (length(delivery_notes) <= 2000),   -- visible to customer
  assigned_to          uuid references public.profiles (id) on delete set null,  -- production lead
  is_demo              boolean not null default false,
  created_by           uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  completed_at         timestamptz
);
create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_status_idx on public.orders (status);
create index orders_assigned_idx on public.orders (assigned_to);

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  description  text not null check (length(description) between 1 and 500),
  specs        text check (length(specs) <= 3000),
  quantity     numeric(14,2) not null check (quantity > 0),
  unit         text not null default 'pcs' check (length(unit) <= 20),
  unit_price   numeric(14,4) not null check (unit_price >= 0),
  line_total   numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  sort_order   integer not null default 0
);
create index order_items_order_idx on public.order_items (order_id, sort_order);

create table public.order_status_history (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  from_status       public.order_status,
  to_status         public.order_status not null,
  customer_message  text check (length(customer_message) <= 1000),
  changed_by        uuid references public.profiles (id) on delete set null,
  changed_at        timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, changed_at);

-- Staff-only production / internal notes
create table public.order_internal_notes (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  body        text not null check (length(body) between 1 and 5000),
  author_id   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index order_internal_notes_order_idx on public.order_internal_notes (order_id, created_at);

create trigger orders_number before insert on public.orders
  for each row execute function private.assign_document_number('ORD', 'number');
create trigger orders_updated_at before update on public.orders
  for each row execute function private.set_updated_at();

-- Who can see an order: customer owner, staff with view-all, or the assigned production lead.
create or replace function private.can_view_order(p_order_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.orders o
    where o.id = p_order_id
      and (
        o.customer_id = private.my_customer_id()
        or private.has_permission('orders.view_all')
        or (private.has_permission('orders.view_assigned') and o.assigned_to = (select auth.uid()))
      )
  )
$$;
grant execute on function private.can_view_order(uuid) to authenticated, service_role;

-- Staff who may only update status cannot change any other order field.
create or replace function private.guard_order_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if private.is_service() or private.has_permission('orders.edit') then
    null;
  elsif (to_jsonb(new) - 'status' - 'updated_at' - 'completed_at')
        is distinct from (to_jsonb(old) - 'status' - 'updated_at' - 'completed_at') then
    raise exception 'You can only update the order status' using errcode = '42501';
  end if;

  if new.status = 'completed' and old.status <> 'completed' then
    new.completed_at := now();
  end if;
  return new;
end $$;

create trigger orders_guard before update on public.orders
  for each row execute function private.guard_order_update();

-- Every status change is written to the history (with an optional customer message).
create or replace function private.record_order_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status, customer_message, changed_by)
    values (
      new.id,
      case when tg_op = 'UPDATE' then old.status end,
      new.status,
      nullif(current_setting('app.status_message', true), ''),
      auth.uid()
    );
  end if;
  return null;
end $$;

create trigger orders_status_history after insert or update of status on public.orders
  for each row execute function private.record_order_status();

-- Production view of order lines: specifications without prices.
create view public.order_items_spec with (security_barrier) as
  select id, order_id, product_id, description, specs, quantity, unit, sort_order
  from public.order_items
  where private.can_view_order(order_id) and (private.is_staff() or private.my_customer_id() is not null);

-- ---------------------------------------------------------------------------
-- Workflow functions (called by the app)
-- ---------------------------------------------------------------------------

-- Staff: move an order to a new stage with an optional message for the customer.
create or replace function public.update_order_status(
  p_order_id uuid, p_status public.order_status, p_customer_message text default null)
returns void language plpgsql set search_path = '' as $$
begin
  if not (private.has_permission('orders.update_status') and private.can_view_order(p_order_id)) then
    raise exception 'You do not have permission to update this order' using errcode = '42501';
  end if;
  perform set_config('app.status_message', coalesce(left(trim(p_customer_message), 1000), ''), true);
  update public.orders set status = p_status where id = p_order_id;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  perform set_config('app.status_message', '', true);
end $$;

-- Customer: accept or decline a quotation that was sent to them.
create or replace function public.respond_to_quotation(
  p_quotation_id uuid, p_accept boolean, p_note text default null)
returns public.quotation_status language plpgsql security definer set search_path = '' as $$
declare
  v_q public.quotations;
begin
  select * into v_q from public.quotations where id = p_quotation_id for update;
  if v_q.id is null or v_q.customer_id is distinct from private.my_customer_id() then
    raise exception 'Quotation not found' using errcode = 'P0002';
  end if;
  if v_q.status <> 'sent' then
    raise exception 'This quotation can no longer be answered' using errcode = '42501';
  end if;
  if v_q.valid_until is not null and v_q.valid_until < (now() at time zone 'Asia/Karachi')::date then
    update public.quotations set status = 'expired' where id = v_q.id;
    return 'expired';
  end if;

  update public.quotations
     set status = case when p_accept then 'accepted' else 'rejected' end::public.quotation_status,
         responded_at = now(),
         customer_response_note = left(nullif(trim(p_note), ''), 2000)
   where id = v_q.id;

  if v_q.enquiry_id is not null and p_accept then
    update public.enquiries set status = 'won' where id = v_q.enquiry_id;
  end if;

  return case when p_accept then 'accepted' else 'rejected' end::public.quotation_status;
end $$;

-- Staff: turn an accepted quotation into an order (lines are copied and frozen).
create or replace function public.convert_quotation_to_order(p_quotation_id uuid)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_q        public.quotations;
  v_order_id uuid;
begin
  if not private.has_permission('orders.edit') then
    raise exception 'You do not have permission to create orders' using errcode = '42501';
  end if;
  select * into v_q from public.quotations where id = p_quotation_id;
  if v_q.id is null then
    raise exception 'Quotation not found' using errcode = 'P0002';
  end if;
  if v_q.status <> 'accepted' then
    raise exception 'Only accepted quotations can become orders' using errcode = '42501';
  end if;

  insert into public.orders (customer_id, quotation_id, currency, is_demo)
  values (v_q.customer_id, v_q.id, v_q.currency, v_q.is_demo)
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, description, specs, quantity, unit, unit_price, sort_order)
  select v_order_id, product_id, description, specs, quantity, unit, unit_price, sort_order
  from public.quotation_items where quotation_id = v_q.id;

  update public.customers set status = 'active' where id = v_q.customer_id and status = 'lead';
  return v_order_id;
end $$;
