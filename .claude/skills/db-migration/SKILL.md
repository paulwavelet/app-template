---
name: db-migration
description: Use when the database schema must change - new table, new column, index, constraint, RLS policy, rename, deletion of a column or table, data backfill. Triggers on "ajoute un champ", "nouvelle table", "il faut stocker", "supprime la colonne", "change le type de", "les données doivent", "migration".
---

# Database migration (Supabase / Postgres)

## Golden rules
- Every schema change is a **new** SQL file in `supabase/migrations/`. Never edit a migration that is committed or applied — a hook blocks it; write a new one that corrects it.
- Claude applies migrations to **DEV only** (Supabase MCP is scoped to the DEV project). PROD is migrated by `deploy.yml` after a merge to `main`, once CI is green, right **before** the new code goes live. Never connect to or run SQL on PROD.
- No destructive change (DROP, column type narrowing, DELETE/UPDATE of existing rows, NOT NULL on a populated column) without: a French explanation of what data could be lost or broken, and his explicit "oui".
- Removing, renaming or retyping a column or table, or making it `not null`: **always two PRs** (below). CI refuses a destructive migration shipped with other files (`npm run check:migrations`, ADR 0007).

## 1. Design
- Check the current schema first: MCP `list_tables`, read existing migrations and `docs/architecture.md`.
- Normalize where it helps (no duplicated business data); one table per business concept; `snake_case`, plural table names.
- Every table: `id uuid primary key default gen_random_uuid()`, `created_at timestamptz not null default now()`, `updated_at` if rows change, owner/organisation column when data is scoped.
- Constraints in the database, not only in code: `NOT NULL`, `REFERENCES … ON DELETE …` (choose consciously), `CHECK` (statuses, positive amounts), `UNIQUE` (natural keys, dedupe keys for imports).
- Indexes: every foreign key, every column used in frequent filters/sorts; composite indexes matching real queries. No speculative indexes.
- Money as `numeric(12,2)` or integer cents; dates as `date` / `timestamptz`; enums as `text` + `CHECK` (easier to evolve).

## 2. Write the file
- Name: `supabase/migrations/<YYYYMMDDHHMMSS>_<verb>_<object>.sql` (UTC timestamp, e.g. `20261201093000_create_tenders.sql`).
- Wrap multi-statement changes in `begin; … commit;` when they must be atomic.
- **RLS, always** for every new table in the `public` schema:
  ```sql
  alter table public.tenders enable row level security;
  create policy "tenders_select_own_org" on public.tenders
    for select to authenticated using (org_id = (select public.current_org_id()));
  ```
  Role-based rows: use the existing `public.has_role('<role>')` helper, e.g. `using ((select public.has_role('admin')))` or `using ((select auth.uid()) = owner_id or (select public.has_role('admin')))`. New role = `alter type public.app_role add value '<role>';` in its own migration (a new enum value cannot be used in the same transaction), then update `server/modules/access/domain/permissions.ts`.
  One policy per operation (select/insert/update/delete), least privilege, `to authenticated` (never `anon` for business data unless explicitly public), use `(select auth.uid())` for performance. Only add the policies the feature needs.
- Evolve without breaking (expand/contract): add nullable column → backfill → add constraint in a later migration; rename = add new + copy + switch code + drop old later.
- The migration runs while the **previous** code is still live (a few seconds to a few minutes): never drop or rename something the live code still reads in the same PR that stops reading it. Drop it in a later PR.

### Remove or rename in two steps (ADR 0007)
1. **Explain** (French, plain words, no jargon), e.g.: « On fait ce changement en deux temps. D'abord l'application arrête d'utiliser l'ancienne case. Une fois cette version en ligne et vérifiée, on supprime la case. Sinon, pendant quelques minutes, l'ancienne version chercherait une case qui n'existe plus et afficherait des erreurs. Je m'occupe des deux mises en ligne : il me faut juste ton OK une fois, pour les deux. »
2. **PR 1** (`feat/…`): the code stops reading and writing it. If data must move (rename, new type): add the new column, copy the data, switch the code — all additive. Normal flow, preview, his test.
3. **PR 2** (`chore/drop-…`, branched from `main`, opened as a **draft**): the destructive migration **only**, plus regenerated types and docs. Its typecheck fails until PR 1 is merged: expected; say so in the PR body.
4. One OK for both, then the `release` skill → « Two-step schema change ».
- Exception, only with his explicit OK and a reason he understood (e.g. dropping a table created by a feature that never went live): `-- destructive-ok: <reason>` on the line before the statement.
- Functions: `security invoker` by default; `security definer` only with `set search_path = ''` and a written reason.

## 3. Apply to DEV and verify
1. MCP `apply_migration` with the file content and its name.
2. MCP `list_tables` to confirm the result.
3. MCP `generate_typescript_types` → update the generated types file; fix typecheck errors in infrastructure adapters.
4. MCP `get_advisors` for **security** and **performance**; fix every finding related to your change (new migration if needed).
5. `npm run check:rls` (static check that every created table enables RLS).
6. Update repository adapters and their tests; integration-test the main queries; watch for N+1 (fetch related data with joins/`in` filters, paginate lists).

## 4. Document
- `docs/architecture.md`: data model section (table, purpose, key relations).
- `docs/business-rules.md`: invariants enforced by constraints (e.g. "un chantier a toujours une agence").
- Destructive or structural choice → ADR via `update-docs`.

## Done when
- [ ] New migration file only; `git diff --stat main -- supabase/migrations` shows no modified existing file.
- [ ] Applied to DEV through MCP; `list_tables` confirms.
- [ ] Types regenerated; `npm run typecheck` passes.
- [ ] `get_advisors` security + performance reviewed, no new finding left.
- [ ] `npm run check:rls` and `npm run test` pass (run, output read).
- [ ] Destructive changes explicitly approved by him in French.
