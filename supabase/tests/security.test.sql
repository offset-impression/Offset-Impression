-- -----------------------------------------------------------------------------
-- Security & workflow tests. Run with:  npm run test:db
-- Each check prints "ok - ..." or stops with "FAIL - ...".
-- Uses fictional TEST users and data only.
-- -----------------------------------------------------------------------------
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

create schema tests;
grant usage on schema tests to anon, authenticated;

create function tests.ok(p_cond boolean, p_label text) returns void language plpgsql as $$
begin
  if p_cond is true then raise notice 'ok - %', p_label;
  else raise exception 'FAIL - %', p_label; end if;
end $$;

create function tests.throws(p_sql text, p_label text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    raise notice 'ok - % (refused: %)', p_label, sqlerrm;
    return;
  end;
  raise exception 'FAIL - % (was allowed)', p_label;
end $$;

create function tests.rows(p_sql text) returns bigint language plpgsql as $$
declare v bigint;
begin
  execute format('select count(*) from (%s) x', p_sql) into v;
  return v;
end $$;

-- Act as a user (session-level, so it survives statements). Superuser only.
create function tests.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), false);
end $$;

grant execute on all functions in schema tests to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Fixtures (as database owner)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'owner@test.local',      now(), '{"full_name":"TEST Owner"}'),
  ('00000000-0000-0000-0000-00000000000b', 'sales@test.local',      now(), '{"full_name":"TEST Sales"}'),
  ('00000000-0000-0000-0000-00000000000c', 'production@test.local', now(), '{"full_name":"TEST Production"}'),
  ('00000000-0000-0000-0000-00000000000d', 'accounts@test.local',   now(), '{"full_name":"TEST Accounts"}'),
  ('00000000-0000-0000-0000-0000000000a1', 'buyer-a@test.local',    now(), '{"full_name":"TEST Buyer A","company_name":"Alpha Apparel (TEST)"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'buyer-b@test.local',    now(), '{"full_name":"TEST Buyer B"}'),
  ('00000000-0000-0000-0000-0000000000c1', 'pending@test.local',    null,  '{"full_name":"TEST Unverified"}');

select private.bootstrap_owner('owner@test.local');
update public.profiles set kind = 'staff', customer_id = null
 where id in ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000d');
insert into public.staff_roles (profile_id, role_id)
select x.pid::uuid, r.id from (values
  ('00000000-0000-0000-0000-00000000000b', 'sales'),
  ('00000000-0000-0000-0000-00000000000c', 'production'),
  ('00000000-0000-0000-0000-00000000000d', 'accounts')) x(pid, rk)
join public.roles r on r.key = x.rk;

select customer_id as cust_a from public.profiles where id = '00000000-0000-0000-0000-0000000000a1' \gset
select customer_id as cust_b from public.profiles where id = '00000000-0000-0000-0000-0000000000b1' \gset
select id as owner_role from public.roles where key = 'owner' \gset

\set owner      '\'00000000-0000-0000-0000-00000000000a\''
\set sales      '\'00000000-0000-0000-0000-00000000000b\''
\set production '\'00000000-0000-0000-0000-00000000000c\''
\set accounts   '\'00000000-0000-0000-0000-00000000000d\''
\set buyer_a    '\'00000000-0000-0000-0000-0000000000a1\''
\set buyer_b    '\'00000000-0000-0000-0000-0000000000b1\''
\set pending    '\'00000000-0000-0000-0000-0000000000c1\''

insert into public.product_categories (id, name, slug, is_visible) values
  ('10000000-0000-0000-0000-000000000001', 'TEST Packaging', 'test-packaging', true),
  ('10000000-0000-0000-0000-000000000002', 'TEST Hidden category', 'test-hidden', false);
insert into public.products (name, slug, category_id, sourcing, is_visible) values
  ('TEST Box', 'test-box', '10000000-0000-0000-0000-000000000001', 'in_house', true),
  ('TEST Draft product', 'test-draft', '10000000-0000-0000-0000-000000000001', 'partner', false),
  ('TEST Product in hidden category', 'test-hidden-cat', '10000000-0000-0000-0000-000000000002', 'in_house', true);

insert into public.enquiries (id, customer_id, contact_name, phone, product_type, quantity)
values ('20000000-0000-0000-0000-000000000001', :'cust_a', 'TEST Buyer A', '03000000000', 'packaging_box', 1000),
       ('20000000-0000-0000-0000-000000000002', :'cust_b', 'TEST Buyer B', '03000000001', 'hang_tags', 500);

\echo '--- Accounts & linking'
select tests.ok((select count(*) from public.notifications n where n.recipient_id = '00000000-0000-0000-0000-00000000000b') = 2
  and (select count(*) from public.notifications n where n.recipient_id = '00000000-0000-0000-0000-00000000000a') = 2
  and (select count(*) from public.notifications n where n.recipient_id = '00000000-0000-0000-0000-00000000000c') = 0,
  'new enquiries notify owner and sales, not production');
select tests.ok((select count(*) from public.profiles where customer_id is not null) = 2, 'verified buyers are linked to customer records');
select tests.ok((select customer_id from public.profiles where id = :pending) is null, 'unverified login is not linked to any customer');
select tests.ok((select company_name from public.customers where id = :'cust_a') = 'Alpha Apparel (TEST)', 'company name copied at sign-up');
select tests.ok((select reference from public.enquiries where id = '20000000-0000-0000-0000-000000000001') ~ '^OI-ENQ-\d{2}-\d{4}$',
  'enquiry gets reference like OI-ENQ-26-0001');

-- ---------------------------------------------------------------------------
\echo '--- Public visitor (anon)'
set role anon;
select tests.login(null);
select tests.ok(tests.rows('select * from public.products') = 1, 'visitor sees only visible products in visible categories');
select tests.ok(tests.rows('select * from public.public_company_profile') = 1, 'visitor can read public company profile');
select tests.throws('select * from public.company_settings', 'visitor cannot read bank/tax settings');
select tests.throws('select * from public.enquiries', 'visitor cannot read enquiries');
select tests.throws('select * from public.customers', 'visitor cannot read customers');
select tests.throws($$insert into public.enquiries (contact_name, phone, product_type) values ('x','03001234567','other')$$,
  'visitor cannot write enquiries directly (server handles form)');
select tests.throws('select public.my_permissions()', 'visitor cannot call app functions');
reset role;

-- ---------------------------------------------------------------------------
\echo '--- Customer data isolation'
set role authenticated;
select tests.login(:buyer_a);
select tests.ok(tests.rows('select * from public.customers') = 1, 'buyer A sees only own customer record');
select tests.ok(tests.rows('select * from public.enquiries') = 1, 'buyer A sees only own enquiry');
select tests.ok(tests.rows('select * from public.profiles') = 1, 'buyer A sees only own profile');
select tests.ok(tests.rows('select * from public.roles') = 0, 'buyer A cannot see roles');
select tests.ok(tests.rows('select * from public.enquiry_notes') = 0, 'buyer A cannot see internal notes');
select tests.ok(tests.rows('select * from public.activity_log') = 0, 'buyer A cannot see activity log');
select tests.ok(tests.rows('select * from public.products') = 1, 'buyer A sees only visible products');
select tests.ok((select count(*) from public.my_permissions()) = 0, 'buyer A has no staff permissions');
select tests.throws($$update public.profiles set kind = 'staff' where id = '00000000-0000-0000-0000-0000000000a1'$$,
  'buyer A cannot make themselves staff');
select tests.throws(format($$update public.profiles set customer_id = %L where id = '00000000-0000-0000-0000-0000000000a1'$$, :'cust_b'),
  'buyer A cannot attach themselves to buyer B''s account');
select tests.throws($$update public.customers set status = 'inactive'$$, 'buyer A cannot change own account status');
update public.customers set phone = '03111111111' where id = :'cust_a';
select tests.ok((select phone from public.customers where id = :'cust_a') = '03111111111', 'buyer A can update own phone');
update public.customers set phone = 'hacked' where id = :'cust_b';   -- silently matches no rows
select tests.throws(format($$insert into public.staff_roles (profile_id, role_id) values ('00000000-0000-0000-0000-0000000000a1', %L)$$, :'owner_role'),
  'buyer A cannot give themselves the owner role');
update public.enquiries set status = 'won';   -- RLS: silently matches nothing
reset role;
select tests.ok((select count(*) from public.enquiries where status = 'won') = 0, 'buyer A cannot change enquiry status');
select tests.ok((select phone from public.customers where id = :'cust_b') is distinct from 'hacked', 'buyer A could not change buyer B');

set role authenticated;
select tests.login(:pending);
select tests.ok(tests.rows('select * from public.customers') = 0, 'unverified user sees no customer data');
reset role;

-- ---------------------------------------------------------------------------
\echo '--- Quotation workflow'
set role authenticated;
select tests.login(:sales);
insert into public.quotations (id, customer_id, enquiry_id, valid_until)
values ('30000000-0000-0000-0000-000000000001', :'cust_a', '20000000-0000-0000-0000-000000000001', current_date + 15);
insert into public.quotation_items (quotation_id, description, quantity, unit_price)
values ('30000000-0000-0000-0000-000000000001', 'TEST Box 10x10x5cm, 4-colour', 1000, 45.50),
       ('30000000-0000-0000-0000-000000000001', 'TEST Lamination', 1000, 4.25);
update public.quotations set tax_rate = 18, discount_amount = 750 where id = '30000000-0000-0000-0000-000000000001';
select tests.ok((select subtotal = 49750 and tax_amount = 8820 and total = 57820
                 from public.quotations where id = '30000000-0000-0000-0000-000000000001'),
  'totals calculated by database: 49,750 - 750 + 18% = 57,820');
reset role;

set role authenticated;
select tests.login(:buyer_a);
select tests.ok(tests.rows('select * from public.quotations') = 0, 'customer cannot see draft quotation');
reset role;

set role authenticated;
select tests.login(:sales);
update public.quotations set requires_approval = true where id = '30000000-0000-0000-0000-000000000001';
select tests.throws($$update public.quotations set status = 'sent' where id = '30000000-0000-0000-0000-000000000001'$$,
  'quotation needing approval cannot be sent');
select tests.throws($$update public.quotations set approved_by = '00000000-0000-0000-0000-00000000000b' where id = '30000000-0000-0000-0000-000000000001'$$,
  'sales cannot approve own quotation');
reset role;

set role authenticated;
select tests.login(:owner);
update public.quotations set approved_by = '00000000-0000-0000-0000-00000000000a' where id = '30000000-0000-0000-0000-000000000001';
reset role;

set role authenticated;
select tests.login(:sales);
update public.quotations set status = 'sent' where id = '30000000-0000-0000-0000-000000000001';
select tests.ok((select sent_at is not null from public.quotations where id = '30000000-0000-0000-0000-000000000001'), 'approved quotation sent');
select tests.throws($$update public.quotation_items set unit_price = 1 where quotation_id = '30000000-0000-0000-0000-000000000001'$$,
  'prices are frozen after sending');
select tests.throws($$update public.quotations set status = 'accepted' where id = '30000000-0000-0000-0000-000000000001'$$,
  'staff cannot accept on the customer''s behalf');
reset role;

set role authenticated;
select tests.login(:buyer_b);
select tests.ok(tests.rows('select * from public.quotations') = 0, 'buyer B cannot see buyer A''s quotation');
select tests.throws($$select public.respond_to_quotation('30000000-0000-0000-0000-000000000001', true)$$,
  'buyer B cannot accept buyer A''s quotation');
reset role;

set role authenticated;
select tests.login(:buyer_a);
select tests.ok(tests.rows('select * from public.quotation_items') = 2, 'buyer A sees lines of sent quotation');
select tests.ok(public.respond_to_quotation('30000000-0000-0000-0000-000000000001', true, 'TEST approve') = 'accepted',
  'buyer A accepts quotation');
select tests.throws($$select public.respond_to_quotation('30000000-0000-0000-0000-000000000001', false)$$,
  'an answered quotation cannot be answered again');
select tests.throws($$select public.convert_quotation_to_order('30000000-0000-0000-0000-000000000001')$$,
  'customer cannot create orders');
reset role;

-- ---------------------------------------------------------------------------
\echo '--- Orders & tracking'
set role authenticated;
select tests.login(:sales);
select public.convert_quotation_to_order('30000000-0000-0000-0000-000000000001') as order_id \gset
select tests.ok((select number ~ '^OI-ORD-' from public.orders where id = :'order_id'), 'order created with OI-ORD number');
select tests.ok(tests.rows(format('select * from public.order_items where order_id = %L', :'order_id')) = 2, 'order lines copied from quotation');
select tests.throws(format($$select public.update_order_status(%L, 'in_production')$$, :'order_id'),
  'sales cannot move production stages');
reset role;

set role authenticated;
select tests.login(:production);
select tests.ok(tests.rows('select * from public.orders') = 0, 'production sees no orders until assigned');
reset role;
set role authenticated;
select tests.login(:owner);
update public.orders set assigned_to = '00000000-0000-0000-0000-00000000000c' where id = :'order_id';
reset role;

set role authenticated;
select tests.login(:production);
select tests.ok(tests.rows('select * from public.orders') = 1, 'production sees the assigned order');
select tests.ok(tests.rows('select * from public.order_items') = 0, 'production cannot see order prices');
select tests.ok(tests.rows('select * from public.order_items_spec') = 2, 'production sees specifications without prices');
select tests.ok(tests.rows('select * from public.invoices') = 0 and tests.rows('select * from public.quotations') = 0,
  'production cannot see invoices or quotations');
select public.update_order_status(:'order_id', 'in_production', 'Printing has started.');
select tests.throws(format($$update public.orders set expected_delivery = current_date where id = %L$$, :'order_id'),
  'production can only change status, not other order details');
insert into public.order_internal_notes (order_id, body) values (:'order_id', 'TEST internal: machine 2 maintenance');
reset role;

set role authenticated;
select tests.login(:buyer_a);
select tests.ok(tests.rows('select * from public.order_status_history') = 2, 'customer sees status history (created + in production)');
select tests.ok((select customer_message from public.order_status_history where to_status = 'in_production') = 'Printing has started.',
  'customer sees the customer-facing message');
select tests.ok(tests.rows('select * from public.order_internal_notes') = 0, 'customer cannot see internal order notes');
select tests.ok(tests.rows('select * from public.order_items') = 2, 'customer sees own order lines with prices');
reset role;

set role authenticated;
select tests.login(:buyer_b);
select tests.ok(tests.rows('select * from public.orders') = 0, 'buyer B cannot see buyer A''s order');
select tests.ok(tests.rows('select * from public.order_items_spec') = 0, 'buyer B cannot see buyer A''s specs');
reset role;

-- ---------------------------------------------------------------------------
\echo '--- Invoices, payments & balances'
set role authenticated;
select tests.login(:sales);
select tests.throws(format($$insert into public.invoices (customer_id, order_id) values (%L, %L)$$, :'cust_a', :'order_id'),
  'sales cannot create invoices');
reset role;

set role authenticated;
select tests.login(:accounts);
insert into public.invoices (id, customer_id, order_id, type)
values ('40000000-0000-0000-0000-000000000001', :'cust_a', :'order_id', 'advance');
insert into public.invoice_items (invoice_id, description, quantity, unit_price)
values ('40000000-0000-0000-0000-000000000001', 'TEST 50% advance for order', 1, 28910);
reset role;

set role authenticated;
select tests.login(:buyer_a);
select tests.ok(tests.rows('select * from public.invoices') = 0, 'customer cannot see draft invoice');
reset role;

set role authenticated;
select tests.login(:accounts);
update public.invoices set status = 'issued' where id = '40000000-0000-0000-0000-000000000001';
select tests.throws($$update public.invoices set discount_amount = 10 where id = '40000000-0000-0000-0000-000000000001'$$,
  'issued invoice cannot be edited');
reset role;

set role authenticated;
select tests.login(:buyer_a);
select tests.ok(tests.rows('select * from public.invoices') = 1, 'customer sees issued invoice');
select tests.throws($$insert into public.payments (invoice_id, amount, status) values ('40000000-0000-0000-0000-000000000001', 28910, 'confirmed')$$,
  'customer cannot mark own payment as confirmed');
insert into public.payments (id, invoice_id, amount, reference)
values ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 28910, 'TEST-IBFT-123');
update public.payments set status = 'confirmed' where id = '50000000-0000-0000-0000-000000000001';  -- RLS: no-op, verified below
select tests.ok((select outstanding = 28910 and awaiting_verification = 28910 from public.customer_balances),
  'receipt upload does not reduce the balance (28,910 still outstanding)');
select tests.ok(tests.rows('select * from public.company_settings') = 1, 'customer can read bank details for paying');
reset role;

set role authenticated;
select tests.login(:buyer_b);
select tests.ok(tests.rows('select * from public.payments') = 0 and tests.rows('select * from public.customer_balances') = 0,
  'buyer B cannot see buyer A''s payments or balance');
select tests.throws($$insert into public.payments (invoice_id, amount) values ('40000000-0000-0000-0000-000000000001', 1)$$,
  'buyer B cannot submit payment against buyer A''s invoice');
reset role;

set role authenticated;
select tests.login(:sales);
select tests.ok(tests.rows('select * from public.payments') = 0, 'sales cannot see payments');
update public.payments set status = 'confirmed' where id = '50000000-0000-0000-0000-000000000001';  -- RLS: no-op
reset role;
select tests.ok((select status from public.payments where id = '50000000-0000-0000-0000-000000000001') = 'submitted', 'customer and sales attempts did not confirm the payment');

set role authenticated;
select tests.login(:accounts);
select tests.throws($$update public.payments set status = 'rejected' where id = '50000000-0000-0000-0000-000000000001'$$,
  'rejecting a payment requires a reason');
update public.payments set status = 'confirmed' where id = '50000000-0000-0000-0000-000000000001';
select tests.ok((select verified_by = '00000000-0000-0000-0000-00000000000d' from public.payments where id = '50000000-0000-0000-0000-000000000001'),
  'confirmation records who verified');
select tests.throws($$update public.payments set amount = 1 where id = '50000000-0000-0000-0000-000000000001'$$,
  'confirmed payment cannot be changed');
select tests.throws($$update public.invoices set status = 'void', void_reason = 'x' where id = '40000000-0000-0000-0000-000000000001'$$,
  'invoice with confirmed payment cannot be voided');
reset role;

set role authenticated;
select tests.login(:buyer_a);
select tests.ok((select outstanding = 0 and paid = 28910 from public.customer_balances), 'after verification the balance is 0');
reset role;

-- ---------------------------------------------------------------------------
\echo '--- Staff permissions & roles'
set role authenticated;
select tests.login(:sales);
update public.company_settings set bank_iban = 'PK00TEST';  -- RLS: silently matches nothing; checked below
select tests.throws($$insert into public.role_permissions select id, 'finance.view' from public.roles where key = 'sales'$$,
  'sales cannot grant themselves finance access');
select tests.ok(tests.rows('select * from public.activity_log') = 0, 'sales cannot read the activity log');
reset role;
select tests.ok((select bank_iban from public.company_settings) is null, 'sales could not change bank details');

set role authenticated;
select tests.login(:owner);
update public.company_settings set bank_iban = 'PK00TEST0000000000000000';
select tests.throws($$delete from public.role_permissions where role_id = (select id from public.roles where key = 'owner')$$,
  'owner permissions cannot be removed');
select tests.throws($$delete from public.staff_roles where profile_id = '00000000-0000-0000-0000-00000000000a'$$,
  'the last owner cannot be removed');
insert into public.role_permissions select id, 'activity.view' from public.roles where key = 'accounts';
select tests.ok(tests.rows($$select * from public.activity_log where entity = 'payments'$$) >= 2, 'payment actions are in the activity log');
select tests.ok(tests.rows($$select * from public.activity_log where entity = 'company_settings' and actor_id = '00000000-0000-0000-0000-00000000000a'$$) = 1,
  'bank detail change logged with the person who made it');
reset role;

set role authenticated;
select tests.login(:accounts);
select tests.ok(tests.rows('select * from public.activity_log') > 0, 'owner can grant a permission to a role (accounts now sees the log)');
select tests.throws($$delete from public.activity_log$$, 'activity log cannot be deleted');
reset role;

-- ---------------------------------------------------------------------------
\echo '--- Files & storage'
insert into storage.objects (bucket_id, name) values
  ('customer-uploads', :'cust_a' || '/artwork-a.pdf'),
  ('customer-uploads', :'cust_b' || '/artwork-b.pdf'),
  ('internal-files', :'order_id' || '/internal.pdf');

set role authenticated;
select tests.login(:buyer_a);
select tests.ok(tests.rows('select * from storage.objects') = 1, 'buyer A sees only own uploaded files');
insert into storage.objects (bucket_id, name) values ('customer-uploads', :'cust_a' || '/new.ai');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('customer-uploads', '%s/x.pdf')$$, :'cust_b'),
  'buyer A cannot upload into buyer B''s folder');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'x.jpg')$$,
  'customer cannot upload product images');
reset role;

set role authenticated;
select tests.login(:production);
select tests.ok(tests.rows($$select * from storage.objects where bucket_id = 'internal-files'$$) = 1, 'production can read internal files');
select tests.ok(tests.rows($$select * from storage.objects where bucket_id = 'payment-receipts'$$) = 0, 'production cannot read payment receipts');
reset role;

-- ---------------------------------------------------------------------------
\echo '--- Support'
set role authenticated;
select tests.login(:buyer_a);
insert into public.support_requests (id, customer_id, subject) values ('60000000-0000-0000-0000-000000000001', :'cust_a', 'TEST delivery question');
insert into public.support_messages (request_id, body, from_staff) values ('60000000-0000-0000-0000-000000000001', 'When will it arrive?', true);
select tests.ok((select from_staff = false from public.support_messages), 'customer cannot pretend to be staff');
select tests.throws(format($$insert into public.support_requests (customer_id, subject) values (%L, 'x')$$, :'cust_b'),
  'buyer A cannot open a request for buyer B');
reset role;

set role authenticated;
select tests.login(:sales);
insert into public.support_messages (request_id, body) values ('60000000-0000-0000-0000-000000000001', 'TEST: dispatch on Friday.');
reset role;
select tests.ok((select status from public.support_requests where id = '60000000-0000-0000-0000-000000000001') = 'answered',
  'staff reply marks request answered');

\o
\echo '=== ALL SECURITY TESTS PASSED ==='
