-- EXAMPLE (notes module): how a role opens extra rows through RLS.
-- Admins can read every note (used by GET /api/admin/notes). Delete with the notes module.

create policy "notes_select_admin" on public.notes
  for select to authenticated
  using ((select public.has_role('admin')));
