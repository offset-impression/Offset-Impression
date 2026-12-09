-- =============================================================================
-- Offset Impression 360 — 0800 File storage buckets and access rules
-- Folder convention: the first folder is the owner key (customer id or enquiry id).
--   product-images    <product_id>/<file>                public read
--   customer-uploads  <customer_id>/<file>               customer artwork & references
--   payment-receipts  <customer_id>/<file>               bank transfer receipts
--   order-files       <customer_id>/<order_id>/<file>    proofs & final files shared with customer
--   internal-files    <order_id>/<file>                  staff only
--   enquiry-files     <enquiry_id>/<file>                website uploads (written by server)
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images',   'product-images',   true,  5242880,
     array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('customer-uploads', 'customer-uploads', false, 52428800, null),
  ('payment-receipts', 'payment-receipts', false, 10485760,
     array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('order-files',      'order-files',      false, 52428800, null),
  ('internal-files',   'internal-files',   false, 52428800, null),
  ('enquiry-files',    'enquiry-files',    false, 26214400, null)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
-- Artwork buckets accept design formats (AI, CDR, PSD, EPS, ZIP...) that browsers often
-- label as application/octet-stream, so file types are checked by the server instead.

-- Product images
create policy "Product editors upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and private.has_permission('products.edit'));
create policy "Product editors change product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and private.has_permission('products.edit'));
create policy "Product editors delete product images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and private.has_permission('products.edit'));

-- Customer uploads & payment receipts: customers write and read their own folder only.
create policy "Customers upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('customer-uploads', 'payment-receipts')
    and (storage.foldername(name))[1] = private.my_customer_id()::text
  );
create policy "Customers read own uploads" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('customer-uploads', 'payment-receipts', 'order-files')
    and (storage.foldername(name))[1] = private.my_customer_id()::text
  );

-- Staff access by permission
create policy "Staff read customer uploads" on storage.objects
  for select to authenticated
  using (
    (bucket_id = 'customer-uploads' and (private.has_permission('files.view') or private.has_permission('enquiries.view')))
    or (bucket_id = 'payment-receipts' and private.has_permission('finance.view'))
    or (bucket_id in ('order-files', 'internal-files') and private.has_permission('files.view'))
    or (bucket_id = 'enquiry-files' and private.has_permission('enquiries.view'))
  );
create policy "Staff upload order and internal files" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('order-files', 'internal-files') and private.has_permission('files.edit'));
create policy "Staff change order and internal files" on storage.objects
  for update to authenticated
  using (bucket_id in ('order-files', 'internal-files') and private.has_permission('files.edit'));
create policy "Staff delete order and internal files" on storage.objects
  for delete to authenticated
  using (bucket_id in ('order-files', 'internal-files') and private.has_permission('files.edit'));
