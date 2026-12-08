-- =============================================================================
-- OFFSET IMPRESSION — Migration 2: sales
-- Production partners (master data), enquiries, artwork & versions, quotations,
-- internal costs, orders, order items, artwork approvals, order timeline,
-- internal notes, and the sales RPCs.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Production partners (staff-only master data; never shown to customers)
-- ---------------------------------------------------------------------------
create table public.production_partners (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(btrim(name)) between 1 and 200),
  contact_name      text check (char_length(contact_name) <= 200),
  phone             text check (char_length(phone) <= 32),
  email             text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  capabilities_note text check (char_length(capabilities_note) <= 4000),
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger production_partners_updated_at before update on public.production_partners
  for each row execute function public._set_updated_at();

-- ---------------------------------------------------------------------------
-- Enquiries (product enquiry, custom quote request, reorder)
-- ---------------------------------------------------------------------------
create table public.enquiries (
  id                  uuid primary key default gen_random_uuid(),
  enquiry_number      text not null unique,
  account_id          uuid not null references public.customer_accounts (id),
  enquiry_type        public.enquiry_type not null,
  product_id          uuid references public.products (id),
  status              public.enquiry_status not null default 'submitted',
  title               text not null check (char_length(btrim(title)) between 1 and 200),
  -- Answers to the product form (validated server-side against form_snapshot),
  -- or a free-form structure for custom requests and reorders.
  specifications      jsonb not null default '{}'
                      check (jsonb_typeof(specifications) = 'object' and pg_column_size(specifications) <= 65536),
  form_snapshot       jsonb,  -- copy of products.enquiry_form at submission (set by trigger)
  required_by         date,
  customer_notes      text check (char_length(customer_notes) <= 5000),
  delivery_address_id uuid references public.addresses (id) on delete set null,
  reorder_of_order_id uuid,   -- FK added below, after orders exists
  submitted_by        uuid references auth.users (id) default auth.uid(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint enquiries_product_needs_product check (enquiry_type <> 'product' or product_id is not null),
  constraint enquiries_reorder_needs_order   check (enquiry_type <> 'reorder' or reorder_of_order_id is not null)
);
create index enquiries_account_idx on public.enquiries (account_id, created_at desc);
create index enquiries_status_idx on public.enquiries (status, created_at desc);
create trigger enquiries_number before insert on public.enquiries
  for each row execute function public._assign_document_number('ENQ', 'enquiry_number');
create trigger enquiries_updated_at before update on public.enquiries
  for each row execute function public._set_updated_at();

create or replace function public._enquiries_before_insert()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_form   jsonb;
  v_active boolean;
begin
  if not public._is_trusted_context() and not public.is_staff() then
    -- customers always submit; reorders only through create_reorder_enquiry()
    new.status := 'submitted';
    new.submitted_by := auth.uid();
    if new.enquiry_type = 'reorder' then
      raise exception 'use create_reorder_enquiry() to reorder' using errcode = '42501';
    end if;
  end if;

  if new.product_id is not null then
    select p.enquiry_form, p.is_active into v_form, v_active
    from public.products p where p.id = new.product_id;
    if not found or not v_active then
      raise exception 'this product is not available for enquiries';
    end if;
    new.form_snapshot := v_form;  -- server-side truth, never client-supplied
  else
    new.form_snapshot := null;
  end if;

  if new.delivery_address_id is not null and not exists (
       select 1 from public.addresses a
       where a.id = new.delivery_address_id and a.account_id = new.account_id) then
    raise exception 'delivery address does not belong to this account';
  end if;
  return new;
end $$;
create trigger enquiries_before_insert before insert on public.enquiries
  for each row execute function public._enquiries_before_insert();

-- ---------------------------------------------------------------------------
-- Artwork: one logical artwork per enquiry attachment or per order item,
-- with immutable, numbered versions.
-- ---------------------------------------------------------------------------
create table public.artworks (
  id            uuid primary key default gen_random_uuid(),
  account_id    uuid not null references public.customer_accounts (id),
  enquiry_id    uuid references public.enquiries (id),
  order_item_id uuid unique,  -- FK added below
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  created_by    uuid references auth.users (id) default auth.uid(),
  created_at    timestamptz not null default now(),
  constraint artworks_one_parent check (num_nonnulls(enquiry_id, order_item_id) = 1)
);
create index artworks_account_idx on public.artworks (account_id);
create index artworks_enquiry_idx on public.artworks (enquiry_id);

create table public.artwork_versions (
  id                      uuid primary key default gen_random_uuid(),
  artwork_id              uuid not null references public.artworks (id),
  version_no              int  not null,
  kind                    public.artwork_version_kind not null,
  storage_bucket          text not null default 'artwork' check (storage_bucket = 'artwork'),
  storage_path            text not null unique,
  file_name               text not null check (char_length(btrim(file_name)) between 1 and 255),
  mime_type               text,
  size_bytes              bigint check (size_bytes > 0),
  checksum_sha256         text check (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  note                    text check (char_length(note) <= 2000),
  derived_from_version_id uuid references public.artwork_versions (id),
  uploaded_by             uuid references auth.users (id) default auth.uid(),
  created_at              timestamptz not null default now(),
  unique (artwork_id, version_no)
);

-- ---------------------------------------------------------------------------
-- Quotations (admin-only writes) and admin-only internal costs
-- ---------------------------------------------------------------------------
create table public.quotations (
  id                        uuid primary key default gen_random_uuid(),
  quotation_number          text not null,
  revision                  int  not null default 1 check (revision >= 1),
  account_id                uuid not null references public.customer_accounts (id),
  enquiry_id                uuid references public.enquiries (id),
  supersedes_id             uuid references public.quotations (id),
  status                    public.quotation_status not null default 'draft',
  currency                  char(3) not null check (currency ~ '^[A-Z]{3}$'),
  valid_until               date,
  subtotal                  numeric(14,2) not null default 0,  -- maintained from items
  discount_amount           numeric(14,2) not null default 0 check (discount_amount >= 0),
  tax_amount                numeric(14,2) not null default 0 check (tax_amount >= 0),
  total                     numeric(14,2) not null default 0 check (total >= 0),  -- derived
  deposit_required_amount   numeric(14,2) not null default 0 check (deposit_required_amount >= 0),
  estimated_turnaround_note text check (char_length(estimated_turnaround_note) <= 500), -- admin-entered only
  terms                     text check (char_length(terms) <= 10000),
  customer_notes            text check (char_length(customer_notes) <= 5000),
  created_by                uuid references auth.users (id) default auth.uid(),
  issued_by                 uuid references auth.users (id),
  issued_at                 timestamptz,
  responded_by              uuid references auth.users (id),
  responded_at              timestamptz,
  response_note             text check (char_length(response_note) <= 2000),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  unique (quotation_number, revision)
);
create index quotations_account_idx on public.quotations (account_id, created_at desc);
create index quotations_enquiry_idx on public.quotations (enquiry_id);
create index quotations_status_idx on public.quotations (status);
create trigger quotations_updated_at before update on public.quotations
  for each row execute function public._set_updated_at();

create table public.quotation_items (
  id                uuid primary key default gen_random_uuid(),
  quotation_id      uuid not null references public.quotations (id) on delete cascade,
  line_no           int  not null,
  product_id        uuid references public.products (id),
  description       text not null check (char_length(btrim(description)) between 1 and 1000),
  specifications    jsonb not null default '{}' check (jsonb_typeof(specifications) = 'object'),
  quantity          numeric(14,3) not null check (quantity > 0),
  unit              text not null default 'pcs' check (char_length(btrim(unit)) between 1 and 20),
  unit_price        numeric(14,4) not null check (unit_price >= 0),
  line_total        numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  requires_artwork  boolean not null default true,
  created_at        timestamptz not null default now(),
  unique (quotation_id, line_no)
);

-- Internal costs: ADMIN ONLY. Never join this into customer-facing queries.
create table public.quotation_item_costs (
  quotation_item_id uuid primary key references public.quotation_items (id) on delete cascade,
  production_route  public.production_route not null default 'in_house',
  partner_id        uuid references public.production_partners (id),
  unit_cost         numeric(14,4) check (unit_cost >= 0),
  cost_breakdown    jsonb not null default '{}' check (jsonb_typeof(cost_breakdown) = 'object'),
  notes             text check (char_length(notes) <= 4000),
  updated_by        uuid references auth.users (id) default auth.uid(),
  updated_at        timestamptz not null default now(),
  constraint quotation_item_costs_route check (production_route = 'partner' or partner_id is null)
);

-- ---------------------------------------------------------------------------
-- Orders and order items (created only by accept_quotation)
-- ---------------------------------------------------------------------------
create table public.orders (
  id                          uuid primary key default gen_random_uuid(),
  order_number                text not null unique,
  account_id                  uuid not null references public.customer_accounts (id),
  quotation_id                uuid not null unique references public.quotations (id),
  status                      public.order_status not null default 'confirmed',
  status_before_hold          public.order_status,
  currency                    char(3) not null,
  subtotal                    numeric(14,2) not null,
  discount_amount             numeric(14,2) not null,
  tax_amount                  numeric(14,2) not null,
  total                       numeric(14,2) not null,
  deposit_required_amount     numeric(14,2) not null,
  delivery_address            jsonb,
  customer_po_reference       text check (char_length(customer_po_reference) <= 100),
  estimated_dispatch_date     date,  -- entered by staff, never defaulted
  artwork_approved_at         timestamptz,
  payment_authorized_at       timestamptz,
  payment_authorization_basis public.payment_authorization_basis,
  payment_authorized_by       uuid references auth.users (id),
  placed_by                   uuid references auth.users (id),
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);
create index orders_account_idx on public.orders (account_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create trigger orders_number before insert on public.orders
  for each row execute function public._assign_document_number('ORD', 'order_number');
create trigger orders_updated_at before update on public.orders
  for each row execute function public._set_updated_at();

create table public.order_items (
  id                          uuid primary key default gen_random_uuid(),
  order_id                    uuid not null references public.orders (id) on delete cascade,
  quotation_item_id           uuid not null references public.quotation_items (id),
  line_no                     int not null,
  product_id                  uuid references public.products (id),
  description                 text not null,
  specifications              jsonb not null default '{}',
  quantity                    numeric(14,3) not null check (quantity > 0),
  unit                        text not null,
  unit_price                  numeric(14,4) not null check (unit_price >= 0),
  line_total                  numeric(14,2) generated always as (round(quantity * unit_price, 2)) stored,
  requires_artwork            boolean not null,
  approved_artwork_version_id uuid references public.artwork_versions (id),
  created_at                  timestamptz not null default now(),
  unique (order_id, line_no)
);

alter table public.artworks
  add constraint artworks_order_item_fk foreign key (order_item_id) references public.order_items (id);
alter table public.enquiries
  add constraint enquiries_reorder_of_order_fk foreign key (reorder_of_order_id) references public.orders (id);
create index enquiries_reorder_idx on public.enquiries (reorder_of_order_id);

-- Customer-visible order timeline. Messages must be customer-safe.
create table public.order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  event_type  public.order_event_type not null,
  from_status public.order_status,
  to_status   public.order_status,
  message     text check (char_length(message) <= 2000),
  actor_id    uuid references auth.users (id) default auth.uid(),
  created_at  timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, id);
create trigger order_events_append_only before update or delete on public.order_events
  for each row execute function public._block_mutation();

-- Artwork decisions, bound to an exact version.
create table public.artwork_approvals (
  id                    uuid primary key default gen_random_uuid(),
  artwork_version_id    uuid not null references public.artwork_versions (id),
  order_item_id         uuid not null references public.order_items (id),
  decision              public.approval_decision not null,
  comment               text check (char_length(comment) <= 4000),
  decided_by            uuid not null references auth.users (id),
  on_behalf_of_customer boolean not null default false,
  created_at            timestamptz not null default now(),
  constraint artwork_approvals_comment_required
    check ((decision = 'approved' and not on_behalf_of_customer) or coalesce(char_length(btrim(comment)), 0) > 0)
);
create index artwork_approvals_item_idx on public.artwork_approvals (order_item_id, created_at);
create trigger artwork_approvals_append_only before update or delete on public.artwork_approvals
  for each row execute function public._block_mutation();

-- Staff-only notes on any entity.
create table public.internal_notes (
  id          uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in
                ('customer_account', 'enquiry', 'quotation', 'order', 'production_job', 'shipment', 'payment')),
  entity_id   uuid not null,
  body        text not null check (char_length(btrim(body)) between 1 and 5000),
  author_id   uuid not null references auth.users (id) default auth.uid(),
  created_at  timestamptz not null default now()
);
create index internal_notes_entity_idx on public.internal_notes (entity_type, entity_id, created_at);
create trigger internal_notes_append_only before update or delete on public.internal_notes
  for each row execute function public._block_mutation();

-- ---------------------------------------------------------------------------
-- Artwork triggers
-- ---------------------------------------------------------------------------
create or replace function public._artworks_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_parent_account uuid;
  v_enquiry_status public.enquiry_status;
begin
  if new.enquiry_id is not null then
    select e.account_id, e.status into v_parent_account, v_enquiry_status
    from public.enquiries e where e.id = new.enquiry_id;
    if v_enquiry_status not in ('submitted', 'under_review') and not public.is_staff()
       and auth.uid() is not null then
      raise exception 'files can no longer be added to this enquiry';
    end if;
  else
    select o.account_id into v_parent_account
    from public.order_items oi join public.orders o on o.id = oi.order_id
    where oi.id = new.order_item_id;
  end if;
  if v_parent_account is null or v_parent_account <> new.account_id then
    raise exception 'artwork account does not match its enquiry/order';
  end if;
  new.created_by := coalesce(auth.uid(), new.created_by);
  return new;
end $$;
create trigger artworks_before_insert before insert on public.artworks
  for each row execute function public._artworks_before_insert();
create trigger artworks_no_delete before delete on public.artworks
  for each row execute function public._block_mutation();

create or replace function public._artwork_versions_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_art          public.artworks;
  v_order_status public.order_status;
  v_meta         jsonb;
begin
  select * into v_art from public.artworks where id = new.artwork_id for update;
  if not found then
    raise exception 'artwork not found';
  end if;

  if v_art.order_item_id is not null then
    select o.status into v_order_status
    from public.order_items oi join public.orders o on o.id = oi.order_id
    where oi.id = v_art.order_item_id;
    if v_order_status not in ('confirmed', 'on_hold') then
      raise exception 'artwork is locked: the order is %', v_order_status;
    end if;
  end if;

  -- Path must be inside this artwork's folder, and the file must really exist.
  if new.storage_path not like (v_art.account_id::text || '/' || v_art.id::text || '/%') then
    raise exception 'storage path must start with %/%/', v_art.account_id, v_art.id;
  end if;
  select o.metadata into v_meta from storage.objects o
  where o.bucket_id = 'artwork' and o.name = new.storage_path;
  if not found then
    raise exception 'uploaded file not found in storage: %', new.storage_path;
  end if;
  new.size_bytes := coalesce((v_meta ->> 'size')::bigint, new.size_bytes);
  new.mime_type  := coalesce(v_meta ->> 'mimetype', new.mime_type);

  if new.derived_from_version_id is not null and not exists (
       select 1 from public.artwork_versions d join public.artworks a on a.id = d.artwork_id
       where d.id = new.derived_from_version_id and a.account_id = v_art.account_id) then
    raise exception 'derived_from_version_id must belong to the same customer account';
  end if;

  select coalesce(max(version_no), 0) + 1 into new.version_no
  from public.artwork_versions where artwork_id = new.artwork_id;
  new.uploaded_by := coalesce(auth.uid(), new.uploaded_by);
  new.created_at  := now();
  return new;
end $$;
create trigger artwork_versions_before_insert before insert on public.artwork_versions
  for each row execute function public._artwork_versions_before_insert();
create trigger artwork_versions_append_only before update or delete on public.artwork_versions
  for each row execute function public._block_mutation();

-- Recompute the artwork gate of an order.
create or replace function public._refresh_artwork_gate(p_order_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.orders o
  set artwork_approved_at = case
        when not exists (select 1 from public.order_items i
                         where i.order_id = o.id and i.requires_artwork
                           and i.approved_artwork_version_id is null)
        then coalesce(o.artwork_approved_at, now())
        else null end
  where o.id = p_order_id;
$$;

-- A new version on an order item invalidates that item's approval.
create or replace function public._artwork_versions_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_item  public.order_items;
  v_title text;
begin
  select oi.* into v_item from public.order_items oi
  join public.artworks a on a.order_item_id = oi.id
  where a.id = new.artwork_id;
  if found and v_item.approved_artwork_version_id is not null then
    update public.order_items set approved_artwork_version_id = null where id = v_item.id;
    perform public._refresh_artwork_gate(v_item.order_id);
    select title into v_title from public.artworks where id = new.artwork_id;
    insert into public.order_events (order_id, event_type, message, actor_id)
    values (v_item.order_id, 'artwork_approval_reset',
            format('New version %s of "%s" uploaded; approval is required again.', new.version_no, v_title),
            auth.uid());
  end if;
  return null;
end $$;
create trigger artwork_versions_after_insert after insert on public.artwork_versions
  for each row execute function public._artwork_versions_after_insert();

-- ---------------------------------------------------------------------------
-- Quotation triggers
-- ---------------------------------------------------------------------------
create or replace function public._quotations_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_prev public.quotations;
begin
  if new.supersedes_id is null then
    new.quotation_number := public.next_document_number('QT');
    new.revision := 1;
  else
    select * into v_prev from public.quotations where id = new.supersedes_id;
    if not found then
      raise exception 'superseded quotation not found';
    end if;
    if v_prev.status not in ('issued', 'declined', 'expired') then
      raise exception 'only an issued, declined or expired quotation can be revised (status: %)', v_prev.status;
    end if;
    new.quotation_number := v_prev.quotation_number;
    new.account_id := v_prev.account_id;
    new.enquiry_id := coalesce(new.enquiry_id, v_prev.enquiry_id);
    select max(revision) + 1 into new.revision
    from public.quotations where quotation_number = v_prev.quotation_number;
  end if;

  if new.enquiry_id is not null and not exists (
       select 1 from public.enquiries e where e.id = new.enquiry_id and e.account_id = new.account_id) then
    raise exception 'enquiry does not belong to this account';
  end if;

  new.status := 'draft';
  new.subtotal := 0;
  new.total := 0;
  new.issued_at := null;  new.issued_by := null;
  new.responded_at := null; new.responded_by := null; new.response_note := null;
  new.created_by := coalesce(auth.uid(), new.created_by);
  return new;
end $$;
create trigger quotations_before_insert before insert on public.quotations
  for each row execute function public._quotations_before_insert();

create or replace function public._quotations_before_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.quotation_number, new.revision, new.account_id, new.supersedes_id, new.created_by, new.created_at)
     is distinct from
     (old.quotation_number, old.revision, old.account_id, old.supersedes_id, old.created_by, old.created_at) then
    raise exception 'quotation identity fields cannot be changed';
  end if;

  if old.status <> 'draft' and
     (new.currency, new.subtotal, new.discount_amount, new.tax_amount, new.deposit_required_amount,
      new.valid_until, new.terms, new.customer_notes, new.estimated_turnaround_note, new.enquiry_id)
     is distinct from
     (old.currency, old.subtotal, old.discount_amount, old.tax_amount, old.deposit_required_amount,
      old.valid_until, old.terms, old.customer_notes, old.estimated_turnaround_note, old.enquiry_id) then
    raise exception 'an issued quotation cannot be edited; create a revision instead';
  end if;

  new.total := new.subtotal - new.discount_amount + new.tax_amount;
  if new.total < 0 then
    raise exception 'discount cannot exceed subtotal plus tax';
  end if;

  if new.status is distinct from old.status then
    if old.status = 'draft' and new.status = 'issued' then
      if not exists (select 1 from public.quotation_items i where i.quotation_id = new.id) then
        raise exception 'add at least one line item before issuing';
      end if;
      if new.valid_until is null or new.valid_until < current_date then
        raise exception 'set a validity date that is not in the past before issuing';
      end if;
      if new.deposit_required_amount > new.total then
        raise exception 'required deposit cannot exceed the quotation total';
      end if;
      new.issued_at := now();
      new.issued_by := coalesce(auth.uid(), new.issued_by);
    elsif old.status = 'issued' and new.status in ('accepted', 'declined') then
      if not public._is_trusted_context() then
        raise exception 'use accept_quotation() or decline_quotation()' using errcode = '42501';
      end if;
    elsif old.status = 'issued' and new.status in ('expired', 'withdrawn', 'superseded') then
      null;
    else
      raise exception 'invalid quotation status change: % -> %', old.status, new.status;
    end if;
  end if;
  return new;
end $$;
create trigger quotations_before_update before update on public.quotations
  for each row execute function public._quotations_before_update();

create or replace function public._quotations_after_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'issued' and old.status = 'draft' then
    if new.supersedes_id is not null then
      update public.quotations set status = 'superseded'
      where id = new.supersedes_id and status = 'issued';
    end if;
    if new.enquiry_id is not null then
      update public.enquiries set status = 'quoted'
      where id = new.enquiry_id and status in ('submitted', 'under_review');
    end if;
  end if;
  return null;
end $$;
create trigger quotations_after_update after update on public.quotations
  for each row execute function public._quotations_after_update();

create or replace function public._quotations_before_delete()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status <> 'draft' then
    raise exception 'only draft quotations can be deleted';
  end if;
  return old;
end $$;
create trigger quotations_before_delete before delete on public.quotations
  for each row execute function public._quotations_before_delete();

-- Line items may change only while the quotation is a draft.
create or replace function public._quotation_items_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_status public.quotation_status;
begin
  select q.status into v_status from public.quotations q
  where q.id = coalesce(new.quotation_id, old.quotation_id);
  if found and v_status <> 'draft' then
    raise exception 'line items of an issued quotation cannot be changed; create a revision instead';
  end if;
  if tg_op = 'UPDATE' and new.quotation_id <> old.quotation_id then
    raise exception 'line items cannot move between quotations';
  end if;
  if tg_op = 'INSERT' and new.line_no is null then
    select coalesce(max(line_no), 0) + 1 into new.line_no
    from public.quotation_items where quotation_id = new.quotation_id;
  end if;
  return coalesce(new, old);
end $$;
create trigger quotation_items_guard before insert or update or delete on public.quotation_items
  for each row execute function public._quotation_items_guard();

create or replace function public._quotation_items_recalc()
returns trigger language plpgsql set search_path = '' as $$
begin
  update public.quotations q
  set subtotal = coalesce((select sum(i.line_total) from public.quotation_items i
                           where i.quotation_id = q.id), 0)
  where q.id = coalesce(new.quotation_id, old.quotation_id) and q.status = 'draft';
  return null;
end $$;
create trigger quotation_items_recalc after insert or update or delete on public.quotation_items
  for each row execute function public._quotation_items_recalc();

-- ---------------------------------------------------------------------------
-- Order guards
-- ---------------------------------------------------------------------------
create or replace function public._orders_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.order_number, new.account_id, new.quotation_id, new.currency, new.subtotal,
      new.discount_amount, new.tax_amount, new.total, new.deposit_required_amount,
      new.placed_by, new.created_at)
     is distinct from
     (old.order_number, old.account_id, old.quotation_id, old.currency, old.subtotal,
      old.discount_amount, old.tax_amount, old.total, old.deposit_required_amount,
      old.placed_by, old.created_at) then
    raise exception 'order commercial terms are fixed when the quotation is accepted';
  end if;

  if not public._is_trusted_context() and
     (new.status, new.status_before_hold, new.artwork_approved_at, new.payment_authorized_at,
      new.payment_authorization_basis, new.payment_authorized_by)
     is distinct from
     (old.status, old.status_before_hold, old.artwork_approved_at, old.payment_authorized_at,
      old.payment_authorization_basis, old.payment_authorized_by) then
    raise exception 'order status and approvals change only through workflow functions (transition_order_status, decide_artwork, authorize_order_payment)'
      using errcode = '42501';
  end if;
  return new;
end $$;
create trigger orders_a_guard before update on public.orders
  for each row execute function public._orders_guard();
create trigger orders_no_delete before delete on public.orders
  for each row execute function public._block_mutation();

create or replace function public._order_items_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.order_id, new.quotation_item_id, new.line_no, new.product_id, new.description,
      new.specifications, new.quantity, new.unit, new.unit_price, new.requires_artwork)
     is distinct from
     (old.order_id, old.quotation_item_id, old.line_no, old.product_id, old.description,
      old.specifications, old.quantity, old.unit, old.unit_price, old.requires_artwork) then
    raise exception 'order items are fixed when the quotation is accepted';
  end if;
  if not public._is_trusted_context()
     and new.approved_artwork_version_id is distinct from old.approved_artwork_version_id then
    raise exception 'use decide_artwork() to approve artwork' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger order_items_guard before update on public.order_items
  for each row execute function public._order_items_guard();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Accept an issued quotation and create the order atomically.
create or replace function public.accept_quotation(
  p_quotation_id          uuid,
  p_delivery_address_id   uuid default null,
  p_customer_po_reference text default null,
  p_note                  text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid      uuid := auth.uid();
  q          public.quotations;
  v_by_admin boolean := false;
  v_addr     jsonb;
  v_order_id uuid;
  v_item_id  uuid;
  v_sum      numeric(14,2);
  it         record;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into q from public.quotations where id = p_quotation_id for update;
  if not found or not (public.is_account_member(q.account_id) or public.is_staff()) then
    raise exception 'quotation not found';
  end if;

  if public.is_account_approver(q.account_id) then
    null;
  elsif public.is_admin() then
    v_by_admin := true;
    if coalesce(btrim(p_note), '') = '' then
      raise exception 'a note is required when accepting on behalf of the customer';
    end if;
  else
    raise exception 'only the account owner or an approver can accept quotations' using errcode = '42501';
  end if;

  if q.status <> 'issued' then
    raise exception 'this quotation cannot be accepted (status: %)', q.status;
  end if;
  if q.valid_until < current_date then
    raise exception 'this quotation expired on %', q.valid_until;
  end if;

  if p_delivery_address_id is not null then
    select to_jsonb(a) - 'id' - 'account_id' - 'is_default' - 'created_at' - 'updated_at'
      into v_addr
    from public.addresses a
    where a.id = p_delivery_address_id and a.account_id = q.account_id;
    if v_addr is null then
      raise exception 'delivery address not found for this account';
    end if;
  end if;

  select coalesce(sum(line_total), 0) into v_sum from public.quotation_items where quotation_id = q.id;
  if v_sum <> q.subtotal then
    raise exception 'quotation totals are inconsistent; contact OFFSET IMPRESSION';
  end if;

  update public.quotations
  set status = 'accepted', responded_at = now(), responded_by = v_uid, response_note = nullif(btrim(p_note), '')
  where id = q.id;

  insert into public.orders
    (account_id, quotation_id, currency, subtotal, discount_amount, tax_amount, total,
     deposit_required_amount, delivery_address, customer_po_reference, placed_by)
  values
    (q.account_id, q.id, q.currency, q.subtotal, q.discount_amount, q.tax_amount, q.total,
     q.deposit_required_amount, v_addr, nullif(btrim(p_customer_po_reference), ''), v_uid)
  returning id into v_order_id;

  for it in select * from public.quotation_items where quotation_id = q.id order by line_no loop
    insert into public.order_items
      (order_id, quotation_item_id, line_no, product_id, description, specifications,
       quantity, unit, unit_price, requires_artwork)
    values
      (v_order_id, it.id, it.line_no, it.product_id, it.description, it.specifications,
       it.quantity, it.unit, it.unit_price, it.requires_artwork)
    returning id into v_item_id;

    if it.requires_artwork then
      insert into public.artworks (account_id, order_item_id, title, created_by)
      values (q.account_id, v_item_id, left(it.description, 200), v_uid);
    end if;
  end loop;

  perform public._refresh_artwork_gate(v_order_id);

  insert into public.order_events (order_id, event_type, to_status, message, actor_id)
  values (v_order_id, 'created', 'confirmed',
          case when v_by_admin
               then format('Order confirmed by OFFSET IMPRESSION on your behalf from quotation %s rev %s. %s',
                           q.quotation_number, q.revision, btrim(p_note))
               else format('Order confirmed from quotation %s rev %s.', q.quotation_number, q.revision) end,
          v_uid);

  if q.enquiry_id is not null then
    update public.enquiries set status = 'closed' where id = q.enquiry_id;
  end if;

  return v_order_id;
end $$;

create or replace function public.decline_quotation(p_quotation_id uuid, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  q public.quotations;
begin
  select * into q from public.quotations where id = p_quotation_id for update;
  if not found or not (public.is_account_member(q.account_id) or public.is_staff()) then
    raise exception 'quotation not found';
  end if;
  if not (public.is_account_approver(q.account_id) or public.is_admin()) then
    raise exception 'only the account owner or an approver can decline quotations' using errcode = '42501';
  end if;
  if q.status <> 'issued' then
    raise exception 'this quotation cannot be declined (status: %)', q.status;
  end if;
  update public.quotations
  set status = 'declined', responded_at = now(), responded_by = auth.uid(),
      response_note = nullif(btrim(p_reason), '')
  where id = q.id;
end $$;

-- Approve a proof or request changes. Binds the decision to the exact version.
create or replace function public.decide_artwork(
  p_version_id uuid,
  p_decision   public.approval_decision,
  p_comment    text default null,
  p_on_behalf  boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_ver    public.artwork_versions;
  v_art    public.artworks;
  v_item   public.order_items;
  v_order  public.orders;
  v_latest int;
  v_id     uuid;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into v_ver from public.artwork_versions where id = p_version_id;
  if not found then
    raise exception 'artwork version not found';
  end if;
  select * into v_art from public.artworks where id = v_ver.artwork_id for update;
  if not (public.is_account_member(v_art.account_id) or public.is_staff()) then
    raise exception 'artwork version not found';
  end if;
  if v_art.order_item_id is null then
    raise exception 'only artwork on an order can be approved';
  end if;
  select * into v_item from public.order_items where id = v_art.order_item_id for update;
  select * into v_order from public.orders where id = v_item.order_id for update;

  if p_on_behalf then
    if not public.is_admin() then
      raise exception 'only admins can record a decision on behalf of a customer' using errcode = '42501';
    end if;
    if coalesce(btrim(p_comment), '') = '' then
      raise exception 'a note is required when recording a decision on behalf of a customer';
    end if;
  elsif not public.is_account_approver(v_order.account_id) then
    raise exception 'only the account owner or an approver can approve artwork' using errcode = '42501';
  end if;

  if v_order.status not in ('confirmed', 'on_hold') then
    raise exception 'artwork decisions are closed for this order (status: %)', v_order.status;
  end if;
  if v_ver.kind <> 'proof' then
    raise exception 'only proofs prepared by OFFSET IMPRESSION can be approved';
  end if;
  select max(version_no) into v_latest from public.artwork_versions where artwork_id = v_art.id;
  if v_ver.version_no <> v_latest then
    raise exception 'a newer version exists; please review the latest proof';
  end if;
  if p_decision = 'changes_requested' and coalesce(btrim(p_comment), '') = '' then
    raise exception 'please describe the changes you need';
  end if;

  insert into public.artwork_approvals
    (artwork_version_id, order_item_id, decision, comment, decided_by, on_behalf_of_customer)
  values (v_ver.id, v_item.id, p_decision, nullif(btrim(p_comment), ''), v_uid, p_on_behalf)
  returning id into v_id;

  update public.order_items
  set approved_artwork_version_id = case when p_decision = 'approved' then v_ver.id else null end
  where id = v_item.id;
  perform public._refresh_artwork_gate(v_order.id);

  insert into public.order_events (order_id, event_type, message, actor_id)
  values (v_order.id,
          case p_decision when 'approved' then 'artwork_approved'::public.order_event_type
                          else 'artwork_changes_requested'::public.order_event_type end,
          format('"%s" proof version %s: %s%s%s', v_art.title, v_ver.version_no,
                 replace(p_decision::text, '_', ' '),
                 case when p_on_behalf then ' (recorded by OFFSET IMPRESSION)' else '' end,
                 coalesce(' — ' || nullif(btrim(p_comment), ''), '')),
          v_uid);
  return v_id;
end $$;

create or replace function public.cancel_enquiry(p_enquiry_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.enquiries;
begin
  select * into e from public.enquiries where id = p_enquiry_id for update;
  if not found or not (public.is_account_member(e.account_id) or public.is_staff()) then
    raise exception 'enquiry not found';
  end if;
  if e.status not in ('submitted', 'under_review') then
    raise exception 'this enquiry can no longer be cancelled (status: %)', e.status;
  end if;
  update public.enquiries set status = 'cancelled' where id = e.id;
end $$;

-- Reorder: a new enquiry from a delivered/completed order. Prices are NOT copied.
create or replace function public.create_reorder_enquiry(p_order_id uuid, p_notes text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  o    public.orders;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  select * into o from public.orders where id = p_order_id;
  if not found or not public.is_account_member(o.account_id) then
    raise exception 'order not found';
  end if;
  if o.status not in ('delivered', 'completed') then
    raise exception 'reorder is available once an order has been delivered';
  end if;

  insert into public.enquiries
    (account_id, enquiry_type, status, title, specifications, customer_notes,
     reorder_of_order_id, submitted_by)
  values
    (o.account_id, 'reorder', 'submitted', 'Reorder of ' || o.order_number,
     jsonb_build_object('items', (
       select coalesce(jsonb_agg(jsonb_build_object(
                'product_id', i.product_id,
                'description', i.description,
                'specifications', i.specifications,
                'previous_quantity', i.quantity,
                'unit', i.unit,
                'approved_artwork_version_id', i.approved_artwork_version_id)
              order by i.line_no), '[]'::jsonb)
       from public.order_items i where i.order_id = o.id)),
     nullif(btrim(p_notes), ''), o.id, auth.uid())
  returning id into v_id;
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.production_partners  enable row level security;
alter table public.enquiries            enable row level security;
alter table public.artworks             enable row level security;
alter table public.artwork_versions     enable row level security;
alter table public.quotations           enable row level security;
alter table public.quotation_items      enable row level security;
alter table public.quotation_item_costs enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_events         enable row level security;
alter table public.artwork_approvals    enable row level security;
alter table public.internal_notes       enable row level security;

-- partners: staff read, admin write
create policy "staff: read partners" on public.production_partners
  for select to authenticated using (public.is_staff());
create policy "admin: manage partners" on public.production_partners
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- enquiries
create policy "member or staff: read enquiries" on public.enquiries
  for select to authenticated using (public.is_account_member(account_id) or public.is_staff());
create policy "member: submit enquiry" on public.enquiries
  for insert to authenticated
  with check (public.is_account_member(account_id) and enquiry_type in ('product', 'custom')
              and status = 'submitted');
create policy "staff: create enquiry" on public.enquiries
  for insert to authenticated with check (public.is_staff());
create policy "staff: update enquiry" on public.enquiries
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- artworks
create policy "member or staff: read artworks" on public.artworks
  for select to authenticated using (public.is_account_member(account_id) or public.is_staff());
create policy "member: add enquiry artwork" on public.artworks
  for insert to authenticated
  with check (public.is_account_member(account_id) and enquiry_id is not null);
create policy "staff: add artwork" on public.artworks
  for insert to authenticated with check (public.is_staff());

-- artwork versions
create policy "member or staff: read artwork versions" on public.artwork_versions
  for select to authenticated
  using (exists (select 1 from public.artworks a where a.id = artwork_versions.artwork_id
                 and (public.is_account_member(a.account_id) or public.is_staff())));
create policy "member: upload customer file" on public.artwork_versions
  for insert to authenticated
  with check (kind = 'customer_upload' and exists (
                select 1 from public.artworks a where a.id = artwork_versions.artwork_id
                and public.is_account_member(a.account_id)));
create policy "staff: upload version" on public.artwork_versions
  for insert to authenticated with check (public.is_staff());

-- quotations: customers never see drafts; only admins write
create policy "member or staff: read quotations" on public.quotations
  for select to authenticated
  using (public.is_staff() or (public.is_account_member(account_id) and status <> 'draft'));
create policy "admin: manage quotations" on public.quotations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "member or staff: read quotation items" on public.quotation_items
  for select to authenticated
  using (exists (select 1 from public.quotations q where q.id = quotation_items.quotation_id
                 and (public.is_staff() or (public.is_account_member(q.account_id) and q.status <> 'draft'))));
create policy "admin: manage quotation items" on public.quotation_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "admin: internal costs" on public.quotation_item_costs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- orders: read by members/staff; staff may update non-workflow fields; no direct insert/delete
create policy "member or staff: read orders" on public.orders
  for select to authenticated using (public.is_account_member(account_id) or public.is_staff());
create policy "staff: update order details" on public.orders
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "member or staff: read order items" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_items.order_id
                 and (public.is_account_member(o.account_id) or public.is_staff())));

create policy "member or staff: read order events" on public.order_events
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_events.order_id
                 and (public.is_account_member(o.account_id) or public.is_staff())));
create policy "staff: post note to customer" on public.order_events
  for insert to authenticated
  with check (public.is_staff() and event_type = 'note' and actor_id = (select auth.uid()));

create policy "member or staff: read approvals" on public.artwork_approvals
  for select to authenticated
  using (exists (select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
                 where oi.id = artwork_approvals.order_item_id
                 and (public.is_account_member(o.account_id) or public.is_staff())));

create policy "staff: read internal notes" on public.internal_notes
  for select to authenticated using (public.is_staff());
create policy "staff: add internal note" on public.internal_notes
  for insert to authenticated with check (public.is_staff() and author_id = (select auth.uid()));
