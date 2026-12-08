-- =============================================================================
-- OFFSET IMPRESSION — Migration 5: storage buckets and policies
--
-- Path conventions (first folder is always the owning scope):
--   catalogue        public   {product_id}/{file}
--   artwork          private  {account_id}/{artwork_id}/{uuid}-{file_name}
--   payment-proofs   private  {account_id}/{order_id}/{uuid}-{file_name}
--   delivery-proofs  private  {account_id}/{shipment_id}/{uuid}-{file_name}
--   qc-photos        private  {production_job_id}/{uuid}-{file_name}
--
-- Private buckets have NO update/delete policies: files are never replaced or
-- removed by app users (version history is preserved). Clients must upload
-- with upsert = false.
--
-- file_size_limit / allowed_mime_types are left NULL until the business
-- confirms limits and accepted formats (docs/08-open-questions.md).
-- =============================================================================

insert into storage.buckets (id, name, public) values
  ('catalogue',       'catalogue',       true),
  ('artwork',         'artwork',         false),
  ('payment-proofs',  'payment-proofs',  false),
  ('delivery-proofs', 'delivery-proofs', false),
  ('qc-photos',       'qc-photos',       false)
on conflict (id) do nothing;

-- catalogue
create policy "catalogue: public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'catalogue');
create policy "catalogue: admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'catalogue' and public.is_admin());
create policy "catalogue: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'catalogue' and public.is_admin());
create policy "catalogue: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'catalogue' and public.is_admin());

-- artwork
create policy "artwork: member or staff read" on storage.objects
  for select to authenticated
  using (bucket_id = 'artwork' and (
           public.is_staff()
           or public.is_account_member(public._try_uuid((storage.foldername(name))[1]))));
create policy "artwork: upload into own artwork folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'artwork' and exists (
                select 1 from public.artworks a
                where a.account_id = public._try_uuid((storage.foldername(name))[1])
                  and a.id = public._try_uuid((storage.foldername(name))[2])
                  and (public.is_staff() or public.is_account_member(a.account_id))));

-- payment proofs
create policy "payment-proofs: member or staff read" on storage.objects
  for select to authenticated
  using (bucket_id = 'payment-proofs' and (
           public.is_staff()
           or public.is_account_member(public._try_uuid((storage.foldername(name))[1]))));
create policy "payment-proofs: upload for own order" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'payment-proofs' and exists (
                select 1 from public.orders o
                where o.account_id = public._try_uuid((storage.foldername(name))[1])
                  and o.id = public._try_uuid((storage.foldername(name))[2])
                  and (public.is_admin() or public.is_account_member(o.account_id))));

-- delivery proofs
create policy "delivery-proofs: member or staff read" on storage.objects
  for select to authenticated
  using (bucket_id = 'delivery-proofs' and (
           public.is_staff()
           or public.is_account_member(public._try_uuid((storage.foldername(name))[1]))));
create policy "delivery-proofs: staff upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'delivery-proofs' and public.is_staff());

-- QC photos
create policy "qc-photos: staff read" on storage.objects
  for select to authenticated using (bucket_id = 'qc-photos' and public.is_staff());
create policy "qc-photos: staff upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'qc-photos' and public.is_staff());
