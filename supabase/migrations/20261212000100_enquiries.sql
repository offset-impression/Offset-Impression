-- Milestone 4: enquiries and artwork upload.
--
--   * Customers add new versions of an enquiry file only while the enquiry is open
--     (new files were already limited by _artworks_before_insert).
--   * Artwork bucket: 50 MB per file (placeholder until the business confirms, docs/08 Q8).
--     File types are checked by the app by extension: design files (.ai, .cdr, .eps) are
--     often sent by browsers without a reliable MIME type, so the bucket does not filter them.
--   * close_enquiry(): staff close an enquiry with a reason the customer can see.

-- New versions of an enquiry file: only while the enquiry is open.
-- Runs with the caller's rights (not security definer), so "trusted context" means a real
-- server-side job, not this function's owner.
create or replace function public._artwork_versions_enquiry_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_status public.enquiry_status;
begin
  select e.status into v_status
  from public.artworks a join public.enquiries e on e.id = a.enquiry_id
  where a.id = new.artwork_id;
  if found and not public._is_trusted_context() and not public.is_staff()
     and v_status not in ('submitted', 'under_review') then
    raise exception 'files can only be added while the enquiry is open (status: %)', v_status
      using errcode = '42501';
  end if;
  return new;
end $$;
create trigger artwork_versions_enquiry_guard before insert on public.artwork_versions
  for each row execute function public._artwork_versions_enquiry_guard();

update storage.buckets set file_size_limit = 50 * 1024 * 1024 where id = 'artwork';

alter table public.enquiries
  add column closed_reason text check (char_length(closed_reason) <= 2000);

-- Staff: close an enquiry (for example "we cannot produce this") with a message for the
-- customer, kept as an internal note too so the reason is on record.
create or replace function public.close_enquiry(p_enquiry_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.enquiries;
begin
  if not public.is_staff() then
    raise exception 'staff only' using errcode = '42501';
  end if;
  if coalesce(btrim(p_reason), '') = '' or char_length(p_reason) > 2000 then
    raise exception 'please give a short reason (up to 2000 characters)';
  end if;
  select * into e from public.enquiries where id = p_enquiry_id for update;
  if not found then
    raise exception 'enquiry not found';
  end if;
  if e.status not in ('submitted', 'under_review') then
    raise exception 'this enquiry is already %', e.status;
  end if;
  update public.enquiries
  set status = 'closed', closed_reason = btrim(p_reason)
  where id = e.id;
  insert into public.internal_notes (entity_type, entity_id, body)
  values ('enquiry', e.id, 'Closed: ' || btrim(p_reason));
end $$;


revoke execute on function public._artwork_versions_enquiry_guard() from public, anon, authenticated;
revoke all on function public.close_enquiry(uuid, text) from public, anon;
grant execute on function public.close_enquiry(uuid, text) to authenticated;
