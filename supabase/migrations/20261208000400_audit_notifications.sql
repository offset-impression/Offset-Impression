-- =============================================================================
-- OFFSET IMPRESSION — Migration 4: audit log, notifications, privileges
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Audit log: full before/after row data for key tables (admin-only)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id         bigint generated always as identity primary key,
  table_name text not null,
  record_pk  text not null,
  action     text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  actor_id   uuid,
  old_data   jsonb,
  new_data   jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_record_idx on public.audit_log (table_name, record_pk, id);
create trigger audit_log_append_only before update or delete on public.audit_log
  for each row execute function public._block_mutation();

-- tg_argv[0] = primary-key column name (default "id")
create or replace function public._audit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_pk  text := coalesce(tg_argv[0], 'id');
  v_row jsonb := to_jsonb(coalesce(new, old));
begin
  if tg_op = 'UPDATE' and to_jsonb(new) = to_jsonb(old) then
    return null;
  end if;
  insert into public.audit_log (table_name, record_pk, action, actor_id, old_data, new_data)
  values (tg_table_name, v_row ->> v_pk, tg_op, auth.uid(),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return null;
end $$;

create trigger audit after insert or update or delete on public.staff_members
  for each row execute function public._audit('user_id');
create trigger audit after insert or update or delete on public.customer_accounts
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.customer_members
  for each row execute function public._audit('user_id');
create trigger audit after insert or update or delete on public.products
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.enquiries
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.quotations
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.quotation_items
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.quotation_item_costs
  for each row execute function public._audit('quotation_item_id');
create trigger audit after insert or update or delete on public.orders
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.order_items
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.payments
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.production_jobs
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.shipments
  for each row execute function public._audit();
create trigger audit after insert or update or delete on public.production_partners
  for each row execute function public._audit();

alter table public.audit_log enable row level security;
create policy "admin: read audit log" on public.audit_log
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- In-app notifications (populated from Milestone 10)
-- ---------------------------------------------------------------------------
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (char_length(kind) <= 60),
  title      text not null check (char_length(title) <= 200),
  body       text check (char_length(body) <= 2000),
  link_path  text check (link_path ~ '^/[^\s]*$'),  -- in-app path only, never an external URL
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
create policy "self: read notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "self: mark notification read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Privileges
-- Supabase grants broad table/function privileges to anon/authenticated by
-- default; RLS is the gate. Tighten further as defence in depth.
-- ---------------------------------------------------------------------------

-- anon: catalogue only
revoke all on all tables in schema public from anon;
grant select on public.service_categories, public.products to anon;

-- notifications: users may only change read_at
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Internal functions are not part of the API.
revoke execute on function
  public.next_document_number(text),
  public._assign_document_number(),
  public._handle_new_user(),
  public._refresh_artwork_gate(uuid),
  public._audit(),
  public._artworks_before_insert(),
  public._artwork_versions_before_insert(),
  public._artwork_versions_after_insert(),
  public._quotations_before_insert(),
  public._quotations_after_update(),
  public._payments_before_insert(),
  public._payments_after_write(),
  public._shipments_after_write(),
  public._orders_status_machine(),
  public._orders_after_status_change()
from public, anon, authenticated;

-- Workflow RPCs: signed-in users only (each checks its own permissions).
revoke execute on function
  public.create_customer_account(public.account_type, text, text, text, text, text),
  public.accept_quotation(uuid, uuid, text, text),
  public.decline_quotation(uuid, text),
  public.decide_artwork(uuid, public.approval_decision, text, boolean),
  public.cancel_enquiry(uuid),
  public.create_reorder_enquiry(uuid, text),
  public.authorize_order_payment(uuid, public.payment_authorization_basis, text),
  public.revoke_payment_authorization(uuid, text),
  public.transition_order_status(uuid, public.order_status, text)
from public, anon;
