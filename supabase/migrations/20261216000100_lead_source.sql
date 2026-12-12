-- How the visitor heard about us, asked on the website's quote form (optional).
-- Staff read it on each request and as a summary, to see which marketing brings leads.

alter table public.quote_requests
  add column lead_source text
  check (lead_source in (
    'google', 'google_maps', 'instagram', 'facebook', 'whatsapp', 'referral', 'existing_customer', 'other'
  ));

create index quote_requests_lead_source_idx on public.quote_requests (lead_source, created_at desc);

-- submit_quote_request() gains p_lead_source (last, optional). The old signature is dropped so
-- there is only one function to call.
drop function public.submit_quote_request(text, int, text, text, jsonb, text, date, text, text, text, text, text, text);

create function public.submit_quote_request(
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
  p_country_code  text default 'PK',
  p_lead_source   text default null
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
    notes, contact_name, company_name, phone, email, city, country_code, submitted_by, lead_source)
  values (
    p_request_type, v_category, v_product, p_quantity, p_specifications, p_required_by,
    nullif(btrim(p_delivery_city), ''), nullif(btrim(p_notes), ''), btrim(p_contact_name),
    nullif(btrim(p_company_name), ''), v_phone, nullif(lower(btrim(p_email)), ''),
    nullif(btrim(p_city), ''), upper(coalesce(nullif(btrim(p_country_code), ''), 'PK')), auth.uid(),
    nullif(btrim(p_lead_source), ''))
  returning * into v_row;

  return query select v_row.id, v_row.request_number;
end $$;

revoke execute on function public.submit_quote_request(text, int, text, text, jsonb, text, date, text, text, text, text, text, text, text) from public;
grant execute on function public.submit_quote_request(text, int, text, text, jsonb, text, date, text, text, text, text, text, text, text) to anon, authenticated;
