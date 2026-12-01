-- Replaces a user's roles in one transaction (used by the admin "Utilisateurs" page).
-- SECURITY INVOKER: it runs with the caller's rights, so the user_roles RLS policies apply
-- (only admins can insert/delete). The server also checks the 'access:manage-roles' permission.

create function public.set_user_roles(target_user uuid, new_roles public.app_role[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new_roles is null or cardinality(new_roles) = 0 then
    raise exception 'A user needs at least one role' using errcode = '22023';
  end if;

  delete from public.user_roles
  where user_id = target_user and role <> all (new_roles);

  insert into public.user_roles (user_id, role, granted_by)
  select target_user, r, (select auth.uid())
  from unnest(new_roles) as r
  on conflict (user_id, role) do nothing;
end;
$$;

revoke execute on function public.set_user_roles(uuid, public.app_role[]) from public, anon;
grant execute on function public.set_user_roles(uuid, public.app_role[]) to authenticated;
