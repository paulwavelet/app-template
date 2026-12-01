-- Roles of each user (RBAC). Read server-side by requireAccess/requirePermission,
-- and usable in RLS policies through public.has_role().
-- To add a business role, write a NEW migration:
--   alter type public.app_role add value 'conducteur_travaux';
-- (then update ROLES and PERMISSIONS in server/modules/access/domain/permissions.ts).

create type public.app_role as enum ('admin', 'member');

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id) on delete set null,
  primary key (user_id, role)
);

comment on table public.user_roles is 'Roles granted to each user. Managed by admins only.';

-- The primary key covers lookups by user; this one serves "who has role X".
create index user_roles_role_idx on public.user_roles (role);
create index user_roles_granted_by_idx on public.user_roles (granted_by);

-- True if the signed-in user has the role. SECURITY DEFINER so policies can call it
-- without recursing into user_roles' own RLS; empty search_path against hijacking.
create function public.has_role(required public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = required
  );
$$;

revoke execute on function public.has_role(public.app_role) from public, anon;
grant execute on function public.has_role(public.app_role) to authenticated;

alter table public.user_roles enable row level security;

-- A user sees his own roles; admins see everyone's.
create policy "user_roles_select_own_or_admin" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role('admin')));

-- Only admins grant, change or revoke roles.
create policy "user_roles_insert_admin" on public.user_roles
  for insert to authenticated
  with check ((select public.has_role('admin')));

create policy "user_roles_update_admin" on public.user_roles
  for update to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));

create policy "user_roles_delete_admin" on public.user_roles
  for delete to authenticated
  using ((select public.has_role('admin')));

-- Every new account starts as a plain member. Admins are granted by hand (docs/operations.md).
create function public.grant_default_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_roles (user_id, role) values (new.id, 'member')
  on conflict do nothing;
  return new;
end;
$$;

revoke execute on function public.grant_default_role() from public, anon, authenticated;

create trigger on_auth_user_created_grant_default_role
  after insert on auth.users
  for each row execute function public.grant_default_role();

-- Accounts created before this migration become members too.
insert into public.user_roles (user_id, role)
select id, 'member' from auth.users
on conflict do nothing;
