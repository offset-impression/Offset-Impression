-- =============================================================================
-- OFFSET IMPRESSION — Migration 11: production and dispatch files (M8–M9)
-- * Size and type limits on QC photos and delivery proofs.
-- * A QC photo must sit in its own job's folder and exist in storage.
-- =============================================================================

update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'qc-photos';

update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
where id = 'delivery-proofs';

create or replace function public._quality_check_photos_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_job uuid;
begin
  select production_job_id into v_job from public.quality_checks where id = new.quality_check_id;
  if v_job is null then
    raise exception 'quality check not found';
  end if;
  if new.storage_path not like (v_job::text || '/%') then
    raise exception 'photo path must start with %/', v_job;
  end if;
  if not exists (select 1 from storage.objects o
                 where o.bucket_id = 'qc-photos' and o.name = new.storage_path) then
    raise exception 'uploaded photo not found in storage';
  end if;
  return new;
end $$;
create trigger quality_check_photos_before_insert before insert on public.quality_check_photos
  for each row execute function public._quality_check_photos_before_insert();
revoke all on function public._quality_check_photos_before_insert() from public, anon, authenticated;
