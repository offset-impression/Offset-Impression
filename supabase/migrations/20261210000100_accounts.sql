-- =============================================================================
-- OFFSET IMPRESSION — Migration 7: accounts support (Milestone 2)
--
--   profiles.email   copy of the sign-in email, kept in sync from auth.users, so
--                    staff screens can show who a person is (staff may read all
--                    profiles; customers only their own). Also lets an admin add
--                    a staff member by email without any secret key in the app.
--   my_context()     one call that tells the app who is signed in: staff role and
--                    customer account memberships.
-- =============================================================================

alter table public.profiles add column email text check (char_length(email) <= 320);
update public.profiles p set email = lower(u.email) from auth.users u where u.id = p.id;
create unique index profiles_email_idx on public.profiles (email);

create or replace function public._handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (new.id,
          coalesce(left(new.raw_user_meta_data ->> 'full_name', 200), ''),
          case when (new.raw_user_meta_data ->> 'phone') ~ '^\+?[0-9 ()-]{6,32}$'
               then new.raw_user_meta_data ->> 'phone' end,
          lower(new.email));
  return new;
end $$;

create or replace function public._sync_user_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = lower(new.email) where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function public._sync_user_email();

-- The email copy is maintained by the triggers above only.
create or replace function public._profiles_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not public._is_trusted_context() and new.email is distinct from old.email then
    raise exception 'email is changed through your sign-in settings' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public._profiles_guard();

revoke execute on function public._sync_user_email(), public._profiles_guard()
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- my_context(): who is signed in
-- ---------------------------------------------------------------------------
create or replace function public.my_context()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', auth.uid(),
    'full_name', (select p.full_name from public.profiles p where p.id = auth.uid()),
    'email', (select p.email from public.profiles p where p.id = auth.uid()),
    'staff_role', (select s.role from public.staff_members s
                   where s.user_id = auth.uid() and s.is_active),
    'accounts', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'display_name', a.display_name,
               'account_type', a.account_type, 'role', m.role)
             order by a.created_at)
      from public.customer_members m
      join public.customer_accounts a on a.id = m.account_id
      where m.user_id = auth.uid() and a.is_active), '[]'::jsonb))
$$;
revoke execute on function public.my_context() from public, anon;
grant execute on function public.my_context() to authenticated;
