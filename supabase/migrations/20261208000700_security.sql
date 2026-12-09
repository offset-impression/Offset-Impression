-- =============================================================================
-- Offset Impression 360 — 0700 Row Level Security & privileges
-- Rule: deny by default. Customers see only their own records; staff see
-- what their permissions allow. Staff-only notes live in separate tables.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Table privileges (defence in depth on top of RLS)
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Public website: catalogue + company contact details only.
grant select on public.product_categories, public.products, public.product_images,
  public.public_company_profile to anon;

-- Never directly writable through the API.
revoke insert, update, delete on public.activity_log, public.order_status_history,
  public.document_sequences, public.permissions, public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke all on public.document_sequences from authenticated;
revoke insert, update, delete on public.invoice_balances, public.customer_balances,
  public.order_items_spec, public.public_company_profile from authenticated;

grant execute on function public.my_permissions(), public.update_order_status(uuid, public.order_status, text),
  public.respond_to_quotation(uuid, boolean, text), public.convert_quotation_to_order(uuid),
  public.respond_to_proof(uuid, boolean, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Shorthands used below:
--   private.has_permission('x')   staff member with permission x (owner has all)
--   private.my_customer_id()      the customer record of the logged-in customer

-- ---------------------------------------------------------------------------
-- Settings, people, roles
-- ---------------------------------------------------------------------------
create policy "Logged-in users read company settings" on public.company_settings
  for select to authenticated using (true);
create policy "Settings editors update company settings" on public.company_settings
  for update to authenticated using (private.has_permission('settings.edit'))
  with check (private.has_permission('settings.edit'));

create policy "Read own profile or staff read all" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or private.is_staff());
create policy "Update own profile or staff managers" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or private.has_permission('staff.manage'))
  with check (id = (select auth.uid()) or private.has_permission('staff.manage'));

create policy "Staff read roles" on public.roles
  for select to authenticated using (private.is_staff());
create policy "Staff managers manage roles" on public.roles
  for all to authenticated using (private.has_permission('staff.manage'))
  with check (private.has_permission('staff.manage'));

create policy "Staff read permissions" on public.permissions
  for select to authenticated using (private.is_staff());

create policy "Staff read role permissions" on public.role_permissions
  for select to authenticated using (private.is_staff());
create policy "Staff managers manage role permissions" on public.role_permissions
  for all to authenticated using (private.has_permission('staff.manage'))
  with check (private.has_permission('staff.manage'));

create policy "Staff read staff roles" on public.staff_roles
  for select to authenticated using (private.is_staff());
create policy "Staff managers manage staff roles" on public.staff_roles
  for all to authenticated using (private.has_permission('staff.manage'))
  with check (private.has_permission('staff.manage'));

-- ---------------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------------
create policy "Customer reads own record; staff with access read all" on public.customers
  for select to authenticated
  using (id = private.my_customer_id() or private.has_permission('customers.view'));
create policy "Staff create customers" on public.customers
  for insert to authenticated with check (private.has_permission('customers.edit'));
create policy "Customer updates own record; staff update" on public.customers
  for update to authenticated
  using (id = private.my_customer_id() or private.has_permission('customers.edit'))
  with check (id = private.my_customer_id() or private.has_permission('customers.edit'));

create policy "Customer and staff read addresses" on public.addresses
  for select to authenticated
  using (customer_id = private.my_customer_id() or private.has_permission('customers.view')
         or private.has_permission('orders.view_all'));
create policy "Customer and staff manage addresses" on public.addresses
  for all to authenticated
  using (customer_id = private.my_customer_id() or private.has_permission('customers.edit'))
  with check (customer_id = private.my_customer_id() or private.has_permission('customers.edit'));

create policy "Staff read customer notes" on public.customer_notes
  for select to authenticated using (private.has_permission('customers.view'));
create policy "Staff add customer notes" on public.customer_notes
  for insert to authenticated
  with check (private.has_permission('customers.edit') and author_id = (select auth.uid()));
create policy "Staff update customer notes" on public.customer_notes
  for update to authenticated using (private.has_permission('customers.edit'))
  with check (private.has_permission('customers.edit'));

-- ---------------------------------------------------------------------------
-- Catalogue (public can read visible items)
-- ---------------------------------------------------------------------------
create policy "Anyone reads visible categories" on public.product_categories
  for select to anon, authenticated using (is_visible or private.has_permission('products.edit'));
create policy "Product editors manage categories" on public.product_categories
  for all to authenticated using (private.has_permission('products.edit'))
  with check (private.has_permission('products.edit'));

create policy "Anyone reads visible products" on public.products
  for select to anon, authenticated
  using ((is_visible and exists (select 1 from public.product_categories c
                                 where c.id = category_id and c.is_visible))
         or private.has_permission('products.edit'));
create policy "Product editors manage products" on public.products
  for all to authenticated using (private.has_permission('products.edit'))
  with check (private.has_permission('products.edit'));

create policy "Anyone reads images of visible products" on public.product_images
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));  -- products RLS applies
create policy "Product editors manage images" on public.product_images
  for all to authenticated using (private.has_permission('products.edit'))
  with check (private.has_permission('products.edit'));

-- ---------------------------------------------------------------------------
-- Enquiries
-- (Website submissions are inserted by trusted server code after validation.)
-- ---------------------------------------------------------------------------
create policy "Customer reads own enquiries; staff read" on public.enquiries
  for select to authenticated
  using (customer_id = private.my_customer_id() or private.has_permission('enquiries.view'));
create policy "Staff create enquiries" on public.enquiries
  for insert to authenticated with check (private.has_permission('enquiries.edit'));
create policy "Staff update enquiries" on public.enquiries
  for update to authenticated using (private.has_permission('enquiries.edit'))
  with check (private.has_permission('enquiries.edit'));

create policy "Staff read enquiry notes" on public.enquiry_notes
  for select to authenticated using (private.has_permission('enquiries.view'));
create policy "Staff add enquiry notes" on public.enquiry_notes
  for insert to authenticated
  with check (private.has_permission('enquiries.edit') and author_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Quotations (customers never see drafts)
-- ---------------------------------------------------------------------------
create policy "Customer reads sent quotations; staff read" on public.quotations
  for select to authenticated
  using ((customer_id = private.my_customer_id() and status in ('sent', 'accepted', 'rejected', 'expired'))
         or private.has_permission('quotations.view'));
create policy "Staff create quotations" on public.quotations
  for insert to authenticated with check (private.has_permission('quotations.edit'));
create policy "Staff update quotations" on public.quotations
  for update to authenticated
  using (private.has_permission('quotations.edit') or private.has_permission('quotations.approve'))
  with check (private.has_permission('quotations.edit') or private.has_permission('quotations.approve'));
create policy "Staff delete draft quotations" on public.quotations
  for delete to authenticated using (private.has_permission('quotations.edit') and status = 'draft');

create policy "Read lines of visible quotations" on public.quotation_items
  for select to authenticated
  using (exists (select 1 from public.quotations q where q.id = quotation_id));  -- quotations RLS applies
create policy "Staff manage quotation lines" on public.quotation_items
  for all to authenticated using (private.has_permission('quotations.edit'))
  with check (private.has_permission('quotations.edit'));

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
-- Same rule as private.can_view_order(), written against the row itself.
create policy "Customer, assigned or permitted staff read orders" on public.orders
  for select to authenticated
  using (customer_id = private.my_customer_id()
         or private.has_permission('orders.view_all')
         or (private.has_permission('orders.view_assigned') and assigned_to = (select auth.uid())));
create policy "Staff create orders" on public.orders
  for insert to authenticated with check (private.has_permission('orders.edit'));
create policy "Staff update orders" on public.orders
  for update to authenticated
  using (private.has_permission('orders.edit')
         or (private.has_permission('orders.update_status')
             and (private.has_permission('orders.view_all') or assigned_to = (select auth.uid()))))
  with check (private.has_permission('orders.edit')
              or (private.has_permission('orders.update_status')
                  and (private.has_permission('orders.view_all') or assigned_to = (select auth.uid()))));

-- Order lines include prices: customers (own) and finance/sales staff only.
-- Production staff use the price-free view public.order_items_spec.
create policy "Read order lines with prices" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.customer_id = private.my_customer_id())
         or private.has_permission('finance.view') or private.has_permission('orders.edit'));
create policy "Staff manage order lines" on public.order_items
  for all to authenticated using (private.has_permission('orders.edit'))
  with check (private.has_permission('orders.edit'));

create policy "Read status history of visible orders" on public.order_status_history
  for select to authenticated using (private.can_view_order(order_id));

create policy "Staff read internal order notes" on public.order_internal_notes
  for select to authenticated using (private.is_staff() and private.can_view_order(order_id));
create policy "Staff add internal order notes" on public.order_internal_notes
  for insert to authenticated
  with check (private.is_staff() and private.can_view_order(order_id) and author_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Invoices & payments (customers never see drafts)
-- ---------------------------------------------------------------------------
create policy "Customer reads issued invoices; finance reads" on public.invoices
  for select to authenticated
  using ((customer_id = private.my_customer_id() and status <> 'draft') or private.has_permission('finance.view'));
create policy "Finance creates invoices" on public.invoices
  for insert to authenticated with check (private.has_permission('invoices.edit'));
create policy "Finance updates invoices" on public.invoices
  for update to authenticated using (private.has_permission('invoices.edit'))
  with check (private.has_permission('invoices.edit'));
create policy "Finance deletes draft invoices" on public.invoices
  for delete to authenticated using (private.has_permission('invoices.edit') and status = 'draft');

create policy "Read lines of visible invoices" on public.invoice_items
  for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id));  -- invoices RLS applies
create policy "Finance manages invoice lines" on public.invoice_items
  for all to authenticated using (private.has_permission('invoices.edit'))
  with check (private.has_permission('invoices.edit'));

create policy "Customer reads own payments; finance reads" on public.payments
  for select to authenticated
  using (customer_id = private.my_customer_id() or private.has_permission('finance.view'));
create policy "Customer submits payment; finance records" on public.payments
  for insert to authenticated
  with check (
    (exists (select 1 from public.invoices i
             where i.id = invoice_id and i.customer_id = private.my_customer_id() and i.status = 'issued')
     and status = 'submitted')
    or private.has_permission('payments.record'));
create policy "Finance updates payments" on public.payments
  for update to authenticated
  using (private.has_permission('payments.record') or private.has_permission('payments.verify'))
  with check (private.has_permission('payments.record') or private.has_permission('payments.verify'));

-- ---------------------------------------------------------------------------
-- Files
-- ---------------------------------------------------------------------------
create policy "Read attachments" on public.attachments
  for select to authenticated
  using (
    (customer_id = private.my_customer_id() and visibility = 'customer')
    or (enquiry_id is not null and private.has_permission('enquiries.view'))
    or (quotation_id is not null and private.has_permission('quotations.view'))
    or (order_id is not null and private.has_permission('files.view') and private.can_view_order(order_id))
    or (payment_id is not null and private.has_permission('finance.view'))
  );
create policy "Customer and staff add attachments" on public.attachments
  for insert to authenticated
  with check (
    uploaded_by = (select auth.uid()) and (
      (customer_id = private.my_customer_id() and visibility = 'customer'
       and bucket in ('customer-uploads', 'payment-receipts')
       and (enquiry_id is null or exists (select 1 from public.enquiries e where e.id = enquiry_id and e.customer_id = private.my_customer_id()))
       and (order_id is null or exists (select 1 from public.orders o where o.id = order_id and o.customer_id = private.my_customer_id()))
       and (payment_id is null or exists (select 1 from public.payments p where p.id = payment_id and p.customer_id = private.my_customer_id()))
       and quotation_id is null)
      or (private.is_staff() and (private.has_permission('files.edit') or private.has_permission('enquiries.edit')
                                  or private.has_permission('payments.record')))
    ));
create policy "Staff remove attachments" on public.attachments
  for delete to authenticated using (private.has_permission('files.edit'));

create policy "Customer reads own files; staff read" on public.customer_files
  for select to authenticated
  using (customer_id = private.my_customer_id() or private.has_permission('files.view'));
create policy "Staff manage customer files" on public.customer_files
  for all to authenticated using (private.has_permission('files.edit'))
  with check (private.has_permission('files.edit'));

-- ---------------------------------------------------------------------------
-- Support & notifications
-- ---------------------------------------------------------------------------
create policy "Customer reads own requests; staff read" on public.support_requests
  for select to authenticated
  using (customer_id = private.my_customer_id() or private.has_permission('customers.view'));
create policy "Customer opens request; staff open" on public.support_requests
  for insert to authenticated
  with check (customer_id = private.my_customer_id() or private.has_permission('customers.edit'));
create policy "Staff update requests" on public.support_requests
  for update to authenticated using (private.has_permission('customers.edit'))
  with check (private.has_permission('customers.edit'));

create policy "Read messages of visible requests" on public.support_messages
  for select to authenticated
  using (exists (select 1 from public.support_requests r where r.id = request_id));  -- RLS applies
create policy "Customer and staff post messages" on public.support_messages
  for insert to authenticated
  with check (exists (select 1 from public.support_requests r
                      where r.id = request_id
                        and (r.customer_id = private.my_customer_id() or private.has_permission('customers.edit'))));

create policy "Read own notifications" on public.notifications
  for select to authenticated using (recipient_id = (select auth.uid()));
create policy "Mark own notifications read" on public.notifications
  for update to authenticated using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

create policy "Permitted staff read activity log" on public.activity_log
  for select to authenticated using (private.has_permission('activity.view'));

-- document_sequences: no policies -> no API access at all.
