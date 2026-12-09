-- =============================================================================
-- OFFSET IMPRESSION — Migration 12: in-app notifications (M10)
-- Notifications are written by the database when something happens, so they
-- cannot be forgotten by a screen and cannot be forged by a user.
-- * Customers (every member of the account): new quotation, new proof, order
--   updates (status, payments, shipments, messages from us).
-- * Staff: new website requests and enquiries; admins also get customer
--   decisions (quotation accepted/declined, proof decisions) and payments to
--   verify; everyone is told when an order goes into production or is ready
--   to dispatch.
-- The person who caused an event is never notified about it.
-- =============================================================================

create or replace function public._notify_account(
  p_account uuid, p_kind text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, link_path)
  select m.user_id, p_kind, left(p_title, 200), left(p_body, 2000), p_link
  from public.customer_members m
  where m.account_id = p_account
    and m.user_id is distinct from auth.uid();
$$;

create or replace function public._notify_staff(
  p_admins_only boolean, p_kind text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, link_path)
  select s.user_id, p_kind, left(p_title, 200), left(p_body, 2000), p_link
  from public.staff_members s
  where s.is_active
    and (not p_admins_only or s.role = 'admin')
    and s.user_id is distinct from auth.uid();
$$;

-- Order timeline events → customers; customer actions and milestones → staff.
create or replace function public._order_events_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  o      public.orders;
  v_body text;
  v_by_customer boolean;
begin
  select * into o from public.orders where id = new.order_id;
  if not found or new.event_type = 'created' then
    return null;
  end if;
  v_body := case
    when new.event_type = 'status_changed' then
      concat_ws(' — ', 'Now: ' || initcap(replace(new.to_status::text, '_', ' ')), new.message)
    else new.message end;

  perform public._notify_account(o.account_id, 'order_' || new.event_type::text,
    'Update on order ' || o.order_number, v_body, '/account/orders/' || o.id);

  v_by_customer := new.actor_id is not null and not exists (
    select 1 from public.staff_members s where s.user_id = new.actor_id);
  if v_by_customer and new.event_type in ('artwork_approved', 'artwork_changes_requested') then
    perform public._notify_staff(true, 'staff_' || new.event_type::text,
      case when new.event_type = 'artwork_approved' then 'Proof approved on ' else 'Changes requested on ' end
        || o.order_number, new.message, '/admin/orders/' || o.id);
  elsif new.event_type = 'payment_recorded' and v_by_customer then
    perform public._notify_staff(true, 'staff_payment_reported',
      'Payment to check on ' || o.order_number, new.message, '/admin/orders/' || o.id);
  elsif new.event_type = 'status_changed' and new.to_status in ('in_production', 'ready_for_dispatch') then
    perform public._notify_staff(false, 'staff_order_' || new.to_status::text,
      o.order_number || case when new.to_status = 'in_production' then ' is ready for production'
                             else ' is ready to dispatch' end,
      null, '/admin/orders/' || o.id);
  end if;
  return null;
end $$;
create trigger order_events_notify after insert on public.order_events
  for each row execute function public._order_events_notify();

-- A new proof on an order item → the customer.
create or replace function public._artwork_versions_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
begin
  if new.kind <> 'proof' then
    return null;
  end if;
  select o.* into v_order
  from public.artworks a
  join public.order_items i on i.id = a.order_item_id
  join public.orders o on o.id = i.order_id
  where a.id = new.artwork_id;
  if found then
    perform public._notify_account(v_order.account_id, 'proof_uploaded',
      'New proof to check on ' || v_order.order_number,
      'Proof version ' || new.version_no || ' is ready for your approval.',
      '/account/orders/' || v_order.id);
  end if;
  return null;
end $$;
create trigger artwork_versions_notify after insert on public.artwork_versions
  for each row execute function public._artwork_versions_notify();

-- Quotations: issued → customer; accepted/declined by the customer → admins.
create or replace function public._quotations_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is not distinct from old.status then
    return null;
  end if;
  if new.status = 'issued' then
    perform public._notify_account(new.account_id, 'quotation_issued',
      'New quotation ' || new.quotation_number,
      'Please review it and accept or decline before it expires.',
      '/account/quotes/' || new.id);
  elsif new.status in ('accepted', 'declined') then
    perform public._notify_staff(true, 'staff_quotation_' || new.status::text,
      'Quotation ' || new.quotation_number || ' ' || new.status::text, null,
      '/admin/quotes/' || new.id);
  end if;
  return null;
end $$;
create trigger quotations_notify after update of status on public.quotations
  for each row execute function public._quotations_notify();

-- New enquiries and website requests → all staff.
create or replace function public._enquiries_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public._notify_staff(false, 'staff_enquiry',
    'New enquiry ' || new.enquiry_number, new.title, '/admin/enquiries/' || new.id);
  return null;
end $$;
create trigger enquiries_notify after insert on public.enquiries
  for each row execute function public._enquiries_notify();

create or replace function public._quote_requests_notify()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public._notify_staff(false, 'staff_quote_request',
    'New website request ' || new.request_number, null, '/admin/quote-requests/' || new.id);
  return null;
end $$;
create trigger quote_requests_notify after insert on public.quote_requests
  for each row execute function public._quote_requests_notify();

-- Keep the table small: users can clear their own read notifications.
create policy "self: delete read notifications" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()) and read_at is not null);
grant delete on public.notifications to authenticated;
revoke insert on public.notifications from authenticated, anon;

revoke execute on function
  public._notify_account(uuid, text, text, text, text),
  public._notify_staff(boolean, text, text, text, text),
  public._order_events_notify(),
  public._artwork_versions_notify(),
  public._quotations_notify(),
  public._enquiries_notify(),
  public._quote_requests_notify()
from public, anon, authenticated;

-- =============================================================================
-- Throttles on what customers can send (staff are not limited). Generous for
-- real use, but they stop a stolen session or a script from flooding the team.
-- =============================================================================
create or replace function public._customer_throttle()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_recent bigint;
  v_limit  int;
begin
  if auth.uid() is null or public.is_staff() then
    return new;
  end if;
  if tg_table_name = 'enquiries' then
    v_limit := 20;
    select count(*) into v_recent from public.enquiries
    where account_id = new.account_id and created_at > now() - interval '1 hour';
  elsif tg_table_name = 'payments' then
    v_limit := 10;
    select count(*) into v_recent from public.payments
    where order_id = new.order_id and created_at > now() - interval '1 hour';
  elsif tg_table_name = 'artwork_versions' then
    v_limit := 30;
    select count(*) into v_recent from public.artwork_versions
    where uploaded_by = auth.uid() and created_at > now() - interval '1 hour';
  else
    return new;
  end if;
  if v_recent >= v_limit then
    raise exception 'too many requests, please wait a few minutes and try again' using errcode = '54000';
  end if;
  return new;
end $$;
create trigger enquiries_a_throttle before insert on public.enquiries
  for each row execute function public._customer_throttle();
create trigger payments_a_throttle before insert on public.payments
  for each row execute function public._customer_throttle();
create trigger artwork_versions_a_throttle before insert on public.artwork_versions
  for each row execute function public._customer_throttle();
create index if not exists artwork_versions_uploader_idx on public.artwork_versions (uploaded_by, created_at);
revoke execute on function public._customer_throttle() from public, anon, authenticated;
