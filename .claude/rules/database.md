---
paths:
  - "supabase/**"
  - "server/**/infrastructure/**"
---
# Database and data management

- Use the `db-migration` skill for any schema change.
- **Migrations are versioned and reproducible**: one new timestamped file in `supabase/migrations/` per change. Never edit a migration that is committed or applied (a hook blocks it) — write a new one.
- Consistent, normalized schema when it makes sense; denormalize only for a measured need, and document it.
- **Integrity in the database**: `not null`, foreign keys, `check`, `unique`, sensible defaults. The database must refuse invalid data even if the code has a bug.
- **RLS enabled on every table** with one policy per operation (select / insert / update / delete), scoped with `auth.uid()` and roles. `npm run check:rls` enforces it.
- Thoughtful indexes: foreign keys, columns used in filters, sorts and joins. Check the Supabase performance advisors.
- **Transactions** for operations that must be atomic (Postgres function called via RPC when several writes must succeed together).
- **Evolve without breaking**: expand → migrate data → contract. Add nullable/defaulted columns first, backfill, then tighten. Never rename or drop a column in use in the same release.
- **Never modify or delete data without understanding the consequences.** Explain them to the user in French and get his explicit OK before any destructive migration or data fix.
- Avoid inefficient queries and N+1: select only needed columns, fetch related data in one query, paginate every list (hard maximum page size).
- Migrations are applied to **dev** via the Supabase MCP, to **prod** only by CI after merge.
