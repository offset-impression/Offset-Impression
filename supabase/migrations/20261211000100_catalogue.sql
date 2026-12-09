-- Milestone 3: catalogue management.
--
--   _valid_enquiry_form(jsonb)  the database's own check of a product's enquiry form
--                               (docs/03 §5). The app validates first with the same rules
--                               (src/features/catalogue/form-definition.ts); this stops
--                               a malformed form reaching customers by any other route.
--   products.image_paths        at most 8, each inside the product's own folder
--   catalogue bucket            images only (JPEG, PNG, WebP), 5 MB each

create or replace function public._valid_enquiry_form(p_form jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  f      jsonb;
  v_keys text[] := array[]::text[];
  v_key  text;
  v_type text;
begin
  if jsonb_typeof(p_form) <> 'array' or jsonb_array_length(p_form) > 30 then
    return false;
  end if;
  for f in select value from jsonb_array_elements(p_form) loop
    if jsonb_typeof(f) <> 'object' then return false; end if;
    v_key := f ->> 'key';
    v_type := f ->> 'type';
    if v_key is null or v_key !~ '^[a-z][a-z0-9_]{0,39}$' or v_key = any (v_keys) then return false; end if;
    v_keys := v_keys || v_key;
    if jsonb_typeof(f -> 'label') is distinct from 'string'
       or char_length(btrim(f ->> 'label')) not between 1 and 120 then
      return false;
    end if;
    if f ? 'help' and (jsonb_typeof(f -> 'help') <> 'string' or char_length(f ->> 'help') > 300) then
      return false;
    end if;
    if f ? 'required' and jsonb_typeof(f -> 'required') <> 'boolean' then return false; end if;
    if v_type is null or v_type not in
       ('text', 'textarea', 'number', 'select', 'multiselect', 'dimensions', 'date', 'boolean') then
      return false;
    end if;
    if v_type in ('select', 'multiselect') then
      if jsonb_typeof(f -> 'options') is distinct from 'array'
         or jsonb_array_length(f -> 'options') not between 1 and 50
         or exists (select 1 from jsonb_array_elements(f -> 'options') o
                    where jsonb_typeof(o) <> 'string' or char_length(btrim(o #>> '{}')) not between 1 and 120)
         or (select count(distinct o) from jsonb_array_elements_text(f -> 'options') o)
            <> jsonb_array_length(f -> 'options') then
        return false;
      end if;
    end if;
    if v_type = 'dimensions' then
      if jsonb_typeof(f -> 'unit_options') is distinct from 'array'
         or jsonb_array_length(f -> 'unit_options') < 1
         or exists (select 1 from jsonb_array_elements(f -> 'unit_options') u
                    where u #>> '{}' not in ('mm', 'cm', 'in', 'ft', 'm')) then
        return false;
      end if;
    end if;
    if v_type = 'number' then
      if (f ? 'min' and jsonb_typeof(f -> 'min') <> 'number')
         or (f ? 'max' and jsonb_typeof(f -> 'max') <> 'number')
         or (f ? 'min' and f ? 'max' and (f ->> 'min')::numeric > (f ->> 'max')::numeric) then
        return false;
      end if;
    end if;
    if v_type in ('text', 'textarea') and f ? 'max_length'
       and (jsonb_typeof(f -> 'max_length') <> 'number'
            or (f ->> 'max_length')::numeric not between 1 and 5000) then
      return false;
    end if;
  end loop;
  return true;
end $$;

alter table public.products
  add constraint products_enquiry_form_valid check (public._valid_enquiry_form(enquiry_form)),
  add constraint products_image_paths_valid check (
    cardinality(image_paths) <= 8
    and array_position(image_paths, null) is null
  );

-- Images live in the product's own folder: {product_id}/{file}.
create or replace function public._products_image_paths_in_folder()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.image_paths) p
             where p !~ ('^' || new.id::text || '/[A-Za-z0-9][A-Za-z0-9._-]{0,120}$')) then
    raise exception 'product images must be stored in the product''s own folder'
      using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger products_image_paths_in_folder before insert or update of image_paths on public.products
  for each row execute function public._products_image_paths_in_folder();

update storage.buckets
set file_size_limit = 5 * 1024 * 1024,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'catalogue';
