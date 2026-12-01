-- EXAMPLE migration (notes module). Copy the pattern, then delete it with the module.
-- Rules: one migration per change, never edit an applied migration, RLS on every table.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null default '' check (char_length(body) <= 5000),
  created_at timestamptz not null default now()
);

comment on table public.notes is 'Example table: personal notes owned by a user.';

-- Matches the main query: a user's notes, newest first.
create index notes_owner_id_created_at_idx on public.notes (owner_id, created_at desc);

-- Row Level Security: without policies, nobody can read or write through the API.
alter table public.notes enable row level security;

create policy "notes_select_own" on public.notes
  for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "notes_insert_own" on public.notes
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "notes_update_own" on public.notes
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "notes_delete_own" on public.notes
  for delete to authenticated
  using ((select auth.uid()) = owner_id);
