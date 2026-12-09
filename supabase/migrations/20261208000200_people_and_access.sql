-- =============================================================================
-- Offset Impression 360 — 0200 People, customers, roles & permissions
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Customers (a company or an individual buyer)
-- ---------------------------------------------------------------------------
create table public.customers (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(name) between 1 and 200),
  company_name  text check (length(company_name) <= 200),
  email         text check (length(email) <= 320),
  phone         text check (length(phone) <= 40),
  whatsapp      text check (length(whatsapp) <= 40),
  city          text check (length(city) <= 100),
  country_code  char(2) not null default 'PK',
  currency      char(3) not null default 'PKR',
  status        text not null default 'lead' check (status in ('lead', 'active', 'inactive')),
  source        text check (length(source) <= 50),
  assigned_to   uuid,
  is_demo       boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid
);
create index customers_email_idx on public.customers (lower(email));
create index customers_assigned_idx on public.customers (assigned_to);
create index customers_name_idx on public.customers (lower(coalesce(company_name, name)));

-- ---------------------------------------------------------------------------
-- Profiles: one per login (customer contact or staff member)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  kind         public.profile_kind not null default 'customer',
  full_name    text check (length(full_name) <= 200),
  phone        text check (length(phone) <= 40),
  customer_id  uuid references public.customers (id) on delete set null,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint staff_have_no_customer check (kind = 'customer' or customer_id is null)
);
create index profiles_customer_idx on public.profiles (customer_id);

alter table public.customers
  add constraint customers_assigned_to_fkey foreign key (assigned_to) references public.profiles (id) on delete set null,
  add constraint customers_created_by_fkey foreign key (created_by) references public.profiles (id) on delete set null;

create table public.addresses (
  id            uuid primary key default gen_random_uuid(),
  customer_id   uuid not null references public.customers (id) on delete cascade,
  label         text check (length(label) <= 60),
  recipient     text check (length(recipient) <= 200),
  phone         text check (length(phone) <= 40),
  line1         text not null check (length(line1) <= 300),
  line2         text check (length(line2) <= 300),
  city          text not null check (length(city) <= 100),
  region        text check (length(region) <= 100),
  postal_code   text check (length(postal_code) <= 20),
  country_code  char(2) not null default 'PK',
  is_default    boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index addresses_customer_idx on public.addresses (customer_id);

-- Staff-only CRM notes and follow-ups
create table public.customer_notes (
  id              uuid primary key default gen_random_uuid(),
  customer_id     uuid not null references public.customers (id) on delete cascade,
  kind            text not null default 'note' check (kind in ('note', 'call', 'whatsapp', 'email', 'meeting')),
  body            text not null check (length(body) between 1 and 5000),
  follow_up_on    date,
  follow_up_done  boolean not null default false,
  author_id       uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);
create index customer_notes_customer_idx on public.customer_notes (customer_id, created_at desc);
create index customer_notes_follow_up_idx on public.customer_notes (follow_up_on) where not follow_up_done;

-- ---------------------------------------------------------------------------
-- Roles & permissions (configurable by the owner)
-- ---------------------------------------------------------------------------
create table public.roles (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z_]{2,40}$'),
  name        text not null,
  description text,
  is_system   boolean not null default false,   -- the owner role cannot be edited or deleted
  created_at  timestamptz not null default now()
);

create table public.permissions (
  code        text primary key,
  area        text not null,
  description text not null,
  sort_order  integer not null default 0
);

create table public.role_permissions (
  role_id          uuid not null references public.roles (id) on delete cascade,
  permission_code  text not null references public.permissions (code) on delete cascade,
  primary key (role_id, permission_code)
);

create table public.staff_roles (
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  role_id      uuid not null references public.roles (id) on delete cascade,
  assigned_at  timestamptz not null default now(),
  assigned_by  uuid references public.profiles (id) on delete set null,
  primary key (profile_id, role_id)
);
create index staff_roles_role_idx on public.staff_roles (role_id);

insert into public.permissions (code, area, description, sort_order) values
  ('customers.view',        'Customers',  'View customers and their history', 10),
  ('customers.edit',        'Customers',  'Add and edit customers, notes and follow-ups; reply to support', 11),
  ('enquiries.view',        'Enquiries',  'View enquiries', 20),
  ('enquiries.edit',        'Enquiries',  'Assign, update and add notes to enquiries', 21),
  ('quotations.view',       'Quotations', 'View quotations', 30),
  ('quotations.edit',       'Quotations', 'Create, edit and send quotations', 31),
  ('quotations.approve',    'Quotations', 'Approve discounts and quotations that need approval', 32),
  ('orders.view_all',       'Orders',     'View all orders', 40),
  ('orders.view_assigned',  'Orders',     'View orders assigned to me', 41),
  ('orders.edit',           'Orders',     'Create orders and edit order details', 42),
  ('orders.update_status',  'Orders',     'Move orders through production stages', 43),
  ('files.view',            'Files',      'View artwork and order files', 50),
  ('files.edit',            'Files',      'Upload and manage artwork and order files', 51),
  ('finance.view',          'Finance',    'View prices, invoices, payments and balances', 60),
  ('invoices.edit',         'Finance',    'Create and issue invoices', 61),
  ('payments.record',       'Finance',    'Record payments received', 62),
  ('payments.verify',       'Finance',    'Confirm or reject payments', 63),
  ('products.edit',         'Products',   'Manage the product catalogue', 70),
  ('staff.manage',          'Settings',   'Invite staff and change roles and permissions', 80),
  ('settings.edit',         'Settings',   'Change company settings, bank details and terms', 81),
  ('activity.view',         'Settings',   'View the activity log', 82);

insert into public.roles (key, name, description, is_system) values
  ('owner',      'Owner',      'Full access to everything',                                     true),
  ('sales',      'Sales',      'Customers, enquiries, quotations and follow-ups',               false),
  ('production', 'Production', 'Assigned orders, production updates and artwork files',          false),
  ('accounts',   'Accounts',   'Invoices, payments, verification and balances',                  false);

-- Owner implicitly has every permission (see private.has_permission); rows kept for display.
insert into public.role_permissions (role_id, permission_code)
select r.id, p.code from public.roles r cross join public.permissions p where r.key = 'owner';

insert into public.role_permissions (role_id, permission_code)
select r.id, x.code
from public.roles r
join (values
  ('sales', 'customers.view'), ('sales', 'customers.edit'),
  ('sales', 'enquiries.view'), ('sales', 'enquiries.edit'),
  ('sales', 'quotations.view'), ('sales', 'quotations.edit'),
  ('sales', 'orders.view_all'), ('sales', 'orders.edit'),
  ('sales', 'files.view'), ('sales', 'files.edit'),
  ('sales', 'products.edit'),
  ('production', 'orders.view_assigned'), ('production', 'orders.update_status'),
  ('production', 'files.view'), ('production', 'files.edit'),
  ('accounts', 'customers.view'), ('accounts', 'enquiries.view'),
  ('accounts', 'quotations.view'), ('accounts', 'orders.view_all'),
  ('accounts', 'finance.view'), ('accounts', 'invoices.edit'),
  ('accounts', 'payments.record'), ('accounts', 'payments.verify')
) as x(role_key, code) on x.role_key = r.key;

-- ---------------------------------------------------------------------------
-- Authorization helpers used by Row Level Security
-- (SECURITY DEFINER so they can read role tables without recursion)
-- ---------------------------------------------------------------------------
create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and kind = 'staff' and is_active
  )
$$;

create or replace function private.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.profiles p
    join public.staff_roles sr on sr.profile_id = p.id
    join public.roles r on r.id = sr.role_id
    where p.id = (select auth.uid()) and p.kind = 'staff' and p.is_active and r.key = 'owner'
  )
$$;

create or replace function private.has_permission(p_code text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.profiles p
    join public.staff_roles sr on sr.profile_id = p.id
    join public.roles r on r.id = sr.role_id
    left join public.role_permissions rp on rp.role_id = r.id and rp.permission_code = p_code
    where p.id = (select auth.uid()) and p.kind = 'staff' and p.is_active
      and (r.key = 'owner' or rp.permission_code is not null)
  )
$$;

create or replace function private.my_customer_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select customer_id from public.profiles
  where id = (select auth.uid()) and kind = 'customer' and is_active
$$;

grant execute on function private.is_staff(), private.is_owner(), private.has_permission(text),
  private.my_customer_id(), private.is_service() to anon, authenticated, service_role;

-- Public RPC for the app: the current user's permission codes.
create or replace function public.my_permissions()
returns setof text language sql stable security definer set search_path = '' as $$
  select p.code from public.permissions p where private.has_permission(p.code)
$$;

-- ---------------------------------------------------------------------------
-- Profile lifecycle
-- ---------------------------------------------------------------------------
-- New login -> profile (always 'customer'; staff status is granted only by the owner).
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 200),
    left(nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), 40)
  )
  on conflict (id) do nothing;

  if new.email_confirmed_at is not null then
    perform private.link_customer_account(new.id);
  end if;
  return new;
end $$;

-- After the email address is verified, link the login to a customer record:
-- reuse an existing record with the same email that has no login yet, else create one.
create or replace function private.link_customer_account(p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_profile  public.profiles;
  v_user     auth.users;
  v_customer uuid;
begin
  select * into v_profile from public.profiles where id = p_user_id;
  if v_profile.id is null or v_profile.kind <> 'customer' or v_profile.customer_id is not null then
    return;
  end if;
  select * into v_user from auth.users where id = p_user_id;

  select c.id into v_customer
  from public.customers c
  where lower(c.email) = lower(v_user.email)
    and not exists (select 1 from public.profiles p where p.customer_id = c.id)
  order by c.created_at
  limit 1;

  if v_customer is null then
    insert into public.customers (name, company_name, email, phone, city, source)
    values (
      coalesce(v_profile.full_name, split_part(v_user.email, '@', 1)),
      left(nullif(trim(v_user.raw_user_meta_data ->> 'company_name'), ''), 200),
      v_user.email,
      v_profile.phone,
      left(nullif(trim(v_user.raw_user_meta_data ->> 'city'), ''), 100),
      'portal_signup'
    )
    returning id into v_customer;
  end if;

  update public.profiles set customer_id = v_customer where id = p_user_id;
end $$;
revoke all on function private.link_customer_account(uuid) from public;

create or replace function private.handle_user_confirmed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    perform private.link_customer_account(new.id);
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();
create trigger on_auth_user_confirmed after update of email_confirmed_at on auth.users
  for each row execute function private.handle_user_confirmed();

-- Users may edit their own name and phone only. Kind, customer link and active
-- status change only through trusted server code or staff managers.
create or replace function private.guard_profile_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if private.is_service() or private.has_permission('staff.manage') then
    return new;
  end if;
  if new.kind is distinct from old.kind
     or new.customer_id is distinct from old.customer_id
     or new.is_active is distinct from old.is_active
     or new.id is distinct from old.id then
    raise exception 'Not allowed to change account type, customer link or status'
      using errcode = '42501';
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function private.guard_profile_update();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Customers may edit their own contact details; status, owner and links are staff-only.
create or replace function private.guard_customer_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if private.is_service() or private.has_permission('customers.edit') then
    return new;
  end if;
  if new.status is distinct from old.status
     or new.assigned_to is distinct from old.assigned_to
     or new.source is distinct from old.source
     or new.currency is distinct from old.currency
     or new.is_demo is distinct from old.is_demo
     or new.created_by is distinct from old.created_by then
    raise exception 'Not allowed to change these customer fields' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger customers_guard before update on public.customers
  for each row execute function private.guard_customer_update();
create trigger customers_updated_at before update on public.customers
  for each row execute function private.set_updated_at();
create trigger addresses_updated_at before update on public.addresses
  for each row execute function private.set_updated_at();

-- Protect the owner role and keep at least one active owner.
create or replace function private.guard_owner_role()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.is_system and not private.is_service() then
    raise exception 'The owner role cannot be changed' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

create or replace function private.guard_owner_permissions()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_role uuid;
begin
  if current_user = 'postgres' and auth.uid() is null then  -- migrations / SQL editor
    return coalesce(new, old);
  end if;
  foreach v_role in array array[
      case when tg_op <> 'INSERT' then old.role_id end,
      case when tg_op <> 'DELETE' then new.role_id end] loop
    if v_role is not null and exists (select 1 from public.roles where id = v_role and is_system) then
      raise exception 'Owner permissions cannot be changed' using errcode = '42501';
    end if;
  end loop;
  return coalesce(new, old);
end $$;

create trigger roles_guard before update or delete on public.roles
  for each row execute function private.guard_owner_role();
create trigger role_permissions_guard before insert or update or delete on public.role_permissions
  for each row execute function private.guard_owner_permissions();

create or replace function private.guard_last_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.staff_roles sr
    join public.roles r on r.id = sr.role_id
    join public.profiles p on p.id = sr.profile_id
    where r.key = 'owner' and p.is_active and p.kind = 'staff'
  ) and exists (select 1 from public.staff_roles) then
    raise exception 'At least one active owner is required' using errcode = '42501';
  end if;
  return null;
end $$;

-- To hand over ownership: add the new owner first, then remove the old one.
create trigger staff_roles_keep_owner after delete or update on public.staff_roles
  for each row execute function private.guard_last_owner();
create trigger profiles_keep_owner after update of is_active, kind on public.profiles
  for each row execute function private.guard_last_owner();

-- Staff roles may only be given to staff profiles.
create or replace function private.guard_staff_role_target()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = new.profile_id and kind = 'staff') then
    raise exception 'Roles can only be assigned to staff accounts' using errcode = '23514';
  end if;
  new.assigned_by := coalesce(new.assigned_by, auth.uid());
  return new;
end $$;

create trigger staff_roles_target before insert or update on public.staff_roles
  for each row execute function private.guard_staff_role_target();

-- One-time setup: make an existing, verified login the first owner.
-- Run from the Supabase SQL editor only (not callable through the API).
create or replace function private.bootstrap_owner(p_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid;
begin
  select id into v_user_id from auth.users where lower(email) = lower(p_email);
  if v_user_id is null then
    raise exception 'No login found for %. Register first, then run this again.', p_email;
  end if;
  update public.profiles set kind = 'staff', customer_id = null, is_active = true where id = v_user_id;
  insert into public.staff_roles (profile_id, role_id)
  select v_user_id, id from public.roles where key = 'owner'
  on conflict do nothing;
  return 'Owner access granted to ' || p_email;
end $$;
revoke all on function private.bootstrap_owner(text) from public, anon, authenticated;
