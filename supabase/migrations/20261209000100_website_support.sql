-- =============================================================================
-- Offset Impression 360 — 0900 Website support
-- * products.enquiry_type: pre-selects the right quote form for a product
-- * staff are notified in the dashboard whenever a new enquiry arrives
-- =============================================================================

alter table public.products add column enquiry_type public.enquiry_product_type;

-- In-app notification for every active staff member who has a given permission.
create or replace function private.notify_staff(p_permission text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (recipient_id, title, body, link)
  select distinct p.id, left(p_title, 200), left(p_body, 1000), p_link
  from public.profiles p
  join public.staff_roles sr on sr.profile_id = p.id
  join public.roles r on r.id = sr.role_id
  left join public.role_permissions rp on rp.role_id = r.id and rp.permission_code = p_permission
  where p.kind = 'staff' and p.is_active and (r.key = 'owner' or rp.permission_code is not null)
$$;
revoke all on function private.notify_staff(text, text, text, text) from public, anon, authenticated;

create or replace function private.on_enquiry_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not new.is_demo then
    perform private.notify_staff(
      'enquiries.view',
      'New enquiry ' || new.reference,
      new.contact_name || coalesce(' · ' || new.company_name, '') || ' · ' || replace(new.product_type::text, '_', ' '),
      '/admin/enquiries/' || new.id
    );
  end if;
  return null;
end $$;

-- Runs after enquiries_number has assigned the reference.
create trigger enquiries_notify after insert on public.enquiries
  for each row execute function private.on_enquiry_created();
