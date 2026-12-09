-- =============================================================================
-- OFFSET IMPRESSION — Migration 6: public website support
--
--   site_settings        public contact details shown on the website (singleton)
--   quote_requests       quote requests from website visitors WITHOUT an account
--                        (staff follow up and, when appropriate, create a customer
--                        account and a proper enquiry; see converted_enquiry_id)
--   submit_quote_request the only way for a visitor to create one (validated,
--                        throttled); visitors can never read requests back
--   quote-request-files  private bucket; a visitor may add up to 3 files to a
--                        request for 30 minutes after submitting it
--
-- Nothing here stores prices, and no contact detail is invented: every
-- site_settings value starts empty until the business enters it.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Site settings (public contact details)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id             boolean primary key default true check (id),
  phone          text check (phone is null or phone ~ '^\+?[0-9 ()-]{6,32}$'),
  whatsapp       text check (whatsapp is null or whatsapp ~ '^\+?[0-9 ()-]{6,32}$'),
  email          text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  address        text check (char_length(address) <= 500),
  business_hours text check (char_length(business_hours) <= 200),
  updated_at     timestamptz not null default now()
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public._set_updated_at();
insert into public.site_settings (id) values (true);

alter table public.site_settings enable row level security;
create policy "public: read site settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "admin: update site settings" on public.site_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant update (phone, whatsapp, email, address, business_hours) on public.site_settings to authenticated;

create trigger audit after insert or update or delete on public.site_settings
  for each row execute function public._audit('id');

-- ---------------------------------------------------------------------------
-- Quote requests from website visitors
-- ---------------------------------------------------------------------------
create type public.quote_request_status as enum ('new', 'contacted', 'converted', 'closed', 'spam');

create table public.quote_requests (
  id                   uuid primary key default gen_random_uuid(),
  request_number       text not null unique,
  status               public.quote_request_status not null default 'new',
  -- What the visitor chose: a service category slug, or 'other'.
  request_type         text not null check (request_type ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(request_type) <= 80),
  category_id          uuid references public.service_categories (id) on delete set null,
  product_id           uuid references public.products (id) on delete set null,
  quantity             int not null check (quantity between 1 and 100000000),
  -- Answers to the questions for that type: { "Label": "answer", ... } (strings only).
  specifications       jsonb not null default '{}'
                       check (jsonb_typeof(specifications) = 'object' and pg_column_size(specifications) <= 16384),
  required_by          date,
  delivery_city        text check (char_length(delivery_city) <= 100),
  notes                text check (char_length(notes) <= 3000),
  contact_name         text not null check (char_length(btrim(contact_name)) between 2 and 200),
  company_name         text check (char_length(company_name) <= 200),
  phone                text not null check (phone ~ '^\+?[0-9 ()-]{6,40}$'),
  email                text check (email is null or (char_length(email) <= 320 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  city                 text check (char_length(city) <= 100),
  country_code         text not null default 'PK' check (country_code ~ '^[A-Z]{2}$'),
  submitted_by         uuid references auth.users (id) on delete set null,
  converted_enquiry_id uuid references public.enquiries (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index quote_requests_status_idx on public.quote_requests (status, created_at desc);
create index quote_requests_phone_idx on public.quote_requests (phone, created_at desc);
create trigger quote_requests_number before insert on public.quote_requests
  for each row execute function public._assign_document_number('QR', 'request_number');
create trigger quote_requests_updated_at before update on public.quote_requests
  for each row execute function public._set_updated_at();
create trigger audit after insert or update or delete on public.quote_requests
  for each row execute function public._audit();

-- Staff may only change the follow-up fields; what the visitor sent is kept as sent.
create or replace function public._quote_requests_before_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if public._is_trusted_context() then
    return new;
  end if;
  if (to_jsonb(new) - array['status', 'converted_enquiry_id', 'updated_at'])
     is distinct from (to_jsonb(old) - array['status', 'converted_enquiry_id', 'updated_at']) then
    raise exception 'only status and converted enquiry can be changed on a quote request' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger quote_requests_before_update before update on public.quote_requests
  for each row execute function public._quote_requests_before_update();

alter table public.quote_requests enable row level security;
create policy "staff: read quote requests" on public.quote_requests
  for select to authenticated using (public.is_staff());
create policy "staff: follow up quote requests" on public.quote_requests
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
-- No insert or delete policies: visitors use submit_quote_request(); nothing is deleted.

revoke all on public.quote_requests from anon, authenticated;
grant select on public.quote_requests to authenticated;
grant update (status, converted_enquiry_id) on public.quote_requests to authenticated;

-- ---------------------------------------------------------------------------
-- submit_quote_request(): the visitor's only way in
-- ---------------------------------------------------------------------------
create or replace function public.submit_quote_request(
  p_request_type  text,
  p_quantity      int,
  p_contact_name  text,
  p_phone         text,
  p_specifications jsonb default '{}',
  p_product_slug  text default null,
  p_required_by   date default null,
  p_delivery_city text default null,
  p_notes         text default null,
  p_company_name  text default null,
  p_email         text default null,
  p_city          text default null,
  p_country_code  text default 'PK'
)
returns table (id uuid, request_number text)
language plpgsql security definer set search_path = '' as $$
declare
  v_category uuid;
  v_product  uuid;
  v_phone    text := btrim(p_phone);
  v_row      public.quote_requests;
begin
  -- Throttle: per phone number, and overall (protects against floods that skip the website's checks).
  if (select count(*) from public.quote_requests q
      where q.phone = v_phone and q.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too many requests, please try again later' using errcode = '54000';
  end if;
  if (select count(*) from public.quote_requests q
      where q.created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too many requests, please try again later' using errcode = '54000';
  end if;

  if p_specifications is null or jsonb_typeof(p_specifications) <> 'object'
     or exists (select 1 from jsonb_each(p_specifications) e
                where jsonb_typeof(e.value) <> 'string' or char_length(e.key) > 80
                   or char_length(e.value #>> '{}') > 1000) then
    raise exception 'invalid specifications' using errcode = '22023';
  end if;

  if p_required_by is not null and p_required_by < (now() at time zone 'Asia/Karachi')::date then
    raise exception 'required-by date is in the past' using errcode = '22023';
  end if;

  select c.id into v_category from public.service_categories c
  where c.slug = p_request_type and c.is_active;
  if v_category is null and p_request_type <> 'other' then
    raise exception 'unknown request type' using errcode = '22023';
  end if;

  if nullif(btrim(p_product_slug), '') is not null then
    select p.id into v_product from public.products p
    join public.service_categories c on c.id = p.category_id
    where p.slug = btrim(p_product_slug) and p.is_active and c.is_active;
  end if;

  insert into public.quote_requests (
    request_type, category_id, product_id, quantity, specifications, required_by, delivery_city,
    notes, contact_name, company_name, phone, email, city, country_code, submitted_by)
  values (
    p_request_type, v_category, v_product, p_quantity, p_specifications, p_required_by,
    nullif(btrim(p_delivery_city), ''), nullif(btrim(p_notes), ''), btrim(p_contact_name),
    nullif(btrim(p_company_name), ''), v_phone, nullif(lower(btrim(p_email)), ''),
    nullif(btrim(p_city), ''), upper(coalesce(nullif(btrim(p_country_code), ''), 'PK')), auth.uid())
  returning * into v_row;

  return query select v_row.id, v_row.request_number;
end $$;

revoke execute on function public._quote_requests_before_update() from public, anon, authenticated;
revoke execute on function public.submit_quote_request(text, int, text, text, jsonb, text, date, text, text, text, text, text, text) from public;
grant execute on function public.submit_quote_request(text, int, text, text, jsonb, text, date, text, text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Files attached to a quote request
--   quote-request-files  private  {quote_request_id}/{uuid}-{file_name}
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit) values
  ('quote-request-files', 'quote-request-files', false, 26214400)  -- 25 MB, placeholder until Q8 is answered
on conflict (id) do nothing;

-- True while a request may still receive files: created within the last 30 minutes,
-- fewer than 3 files so far, and the file has an accepted artwork extension.
create or replace function public._quote_request_accepts_file(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.quote_requests q
    where q.id = public._try_uuid((storage.foldername(p_name))[1])
      and q.created_at > now() - interval '30 minutes'
      and q.status = 'new')
  and array_length(storage.foldername(p_name), 1) = 1
  and lower(substring(p_name from '\.([A-Za-z0-9]{1,5})$')) = any (array[
        'pdf', 'ai', 'eps', 'cdr', 'psd', 'svg', 'png', 'jpg', 'jpeg', 'webp', 'tif', 'tiff', 'zip'])
  and (select count(*) from storage.objects o
       where o.bucket_id = 'quote-request-files'
         and o.name like (storage.foldername(p_name))[1] || '/%') < 3
$$;
revoke execute on function public._quote_request_accepts_file(text) from public;
grant execute on function public._quote_request_accepts_file(text) to anon, authenticated;

create policy "quote-request-files: visitor upload to a new request" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'quote-request-files' and public._quote_request_accepts_file(name));
create policy "quote-request-files: staff read" on storage.objects
  for select to authenticated using (bucket_id = 'quote-request-files' and public.is_staff());
