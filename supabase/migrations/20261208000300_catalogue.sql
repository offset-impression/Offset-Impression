-- =============================================================================
-- Offset Impression 360 — 0300 Product catalogue
-- Products are content: the owner manages them from the dashboard.
-- =============================================================================

create table public.product_categories (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (length(name) between 1 and 120),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  summary          text check (length(summary) <= 300),
  description      text check (length(description) <= 5000),
  sort_order       integer not null default 0,
  is_visible       boolean not null default false,
  seo_title        text check (length(seo_title) <= 70),
  seo_description  text check (length(seo_description) <= 170),
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.products (
  id                 uuid primary key default gen_random_uuid(),
  category_id        uuid not null references public.product_categories (id) on delete restrict,
  name               text not null check (length(name) between 1 and 160),
  slug               text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  summary            text check (length(summary) <= 300),
  description        text check (length(description) <= 10000),
  -- Honesty rule: 'in_house' = produced at our facility; 'partner' = arranged through partners.
  sourcing           public.product_sourcing not null,
  materials          text[] not null default '{}',
  dimensions         text check (length(dimensions) <= 500),
  printing_options   text[] not null default '{}',
  finishing_options  text[] not null default '{}',
  customization      text check (length(customization) <= 2000),
  min_quantity       integer check (min_quantity > 0),          -- only when confirmed
  min_quantity_unit  text check (length(min_quantity_unit) <= 30),
  -- Prices are optional and only shown once an authorised user approves them.
  approved_price     numeric(14,4) check (approved_price >= 0),
  price_currency     char(3),
  price_unit         text check (length(price_unit) <= 40),
  price_approved_by  uuid references public.profiles (id) on delete set null,
  price_approved_at  timestamptz,
  is_visible         boolean not null default false,
  is_featured        boolean not null default false,
  sort_order         integer not null default 0,
  seo_title          text check (length(seo_title) <= 70),
  seo_description    text check (length(seo_description) <= 170),
  is_demo            boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  created_by         uuid references public.profiles (id) on delete set null,
  constraint price_needs_currency check (approved_price is null or price_currency is not null)
);
create index products_category_idx on public.products (category_id, sort_order);
create index products_featured_idx on public.products (is_featured) where is_visible;

create table public.product_images (
  id              uuid primary key default gen_random_uuid(),
  product_id      uuid not null references public.products (id) on delete cascade,
  storage_path    text not null,
  alt_text        text not null default '' check (length(alt_text) <= 200),
  sort_order      integer not null default 0,
  is_placeholder  boolean not null default false,
  created_at      timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create trigger product_categories_updated_at before update on public.product_categories
  for each row execute function private.set_updated_at();
create trigger products_updated_at before update on public.products
  for each row execute function private.set_updated_at();

-- Record who approved a price, automatically.
create or replace function private.stamp_price_approval()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.approved_price is distinct from (case when tg_op = 'UPDATE' then old.approved_price end)
     or new.price_currency is distinct from (case when tg_op = 'UPDATE' then old.price_currency end) then
    if new.approved_price is null then
      new.price_approved_by := null;
      new.price_approved_at := null;
    else
      new.price_approved_by := auth.uid();
      new.price_approved_at := now();
    end if;
  end if;
  return new;
end $$;

create trigger products_price_stamp before insert or update on public.products
  for each row execute function private.stamp_price_approval();
