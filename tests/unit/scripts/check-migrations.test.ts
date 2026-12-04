import { describe, expect, it } from 'vitest'
// @ts-expect-error plain JS script without type declarations
import { checkPullRequest, findDestructiveStatements, findForbiddenFiles } from '../../../scripts/check-migrations.mjs'

const reasons = (sql: string) => findDestructiveStatements(sql).map(({ reason }: { reason: string }) => reason)

describe('check-migrations: destructive statements', () => {
  it('accepts additive changes', () => {
    expect(reasons(`
      create table public.a (id uuid primary key);
      alter table public.a add column note text;
      alter table public.a add column done boolean not null default false;
      create index a_note_idx on public.a (note);
    `)).toEqual([])
  })

  it('flags dropped tables and columns', () => {
    expect(reasons('drop table if exists public.a;')).toEqual(['drops a table'])
    expect(reasons('alter table public.a drop column note;')).toEqual(['drops a column'])
    expect(reasons('alter table only public.a drop if exists note;')).toEqual(['drops a column'])
  })

  it('flags renames, type changes, new not null and dropped types', () => {
    expect(reasons('alter table public.a rename column note to comment;')).toEqual(['renames a column or table'])
    expect(reasons('alter table public.a rename to b;')).toEqual(['renames a column or table'])
    expect(reasons('alter table public.a alter column note type varchar(50);')).toEqual(['changes a column type'])
    expect(reasons('alter table public.a alter column note set data type int using note::int;')).toEqual(['changes a column type'])
    expect(reasons('alter table public.a alter column note set not null;')).toEqual(['makes a column mandatory (not null)'])
    expect(reasons('drop type public.status;')).toEqual(['drops a type'])
  })

  it('ignores harmless drops: constraints, defaults, not null, policies, functions, indexes', () => {
    expect(reasons(`
      alter table public.a drop constraint a_note_check;
      alter table public.a alter column note drop default;
      alter table public.a alter column note drop not null;
      alter table public.a rename constraint a_old to a_new;
      drop policy if exists "a_select" on public.a;
      drop function if exists public.helper();
      drop index if exists a_note_idx;
      drop trigger if exists a_touch on public.a;
    `)).toEqual([])
  })

  it('ignores commented-out statements', () => {
    expect(reasons('-- drop table public.a;\n/* alter table public.a drop column b; */\nselect 1;')).toEqual([])
  })

  it('accepts a statement acknowledged on the line before it, and only that one', () => {
    expect(reasons(`
      -- destructive-ok: table created by this same unreleased feature
      drop table public.draft;
      alter table public.a drop column note;
    `)).toEqual(['drops a column'])
  })

  it('does not accept an acknowledgement without a reason', () => {
    expect(reasons('-- destructive-ok:\ndrop table public.a;')).toEqual(['drops a table'])
  })

  it('reads statements spread over several lines', () => {
    expect(reasons('alter table public.a\n  drop column\n  note;')).toEqual(['drops a column'])
  })
})

describe('check-migrations: pull request verdict', () => {
  const drop = { name: 'supabase/migrations/20261204_drop_note.sql', sql: 'alter table public.a drop column note;' }
  const add = { name: 'supabase/migrations/20261204_add_note.sql', sql: 'alter table public.a add column note text;' }

  it('passes a pull request without destructive migration, whatever it touches', () => {
    expect(checkPullRequest({ addedMigrations: [add], changedFiles: [add.name, 'app/pages/index.vue'] }).ok).toBe(true)
  })

  it('passes a destructive migration shipped with only types and docs', () => {
    const verdict = checkPullRequest({
      addedMigrations: [drop],
      changedFiles: [drop.name, 'app/types/database.types.ts', 'docs/business-rules.md', 'README.md'],
    })
    expect(verdict).toMatchObject({ ok: true, forbiddenFiles: [] })
  })

  it('fails a destructive migration shipped with app code, and lists the code to move', () => {
    const verdict = checkPullRequest({
      addedMigrations: [drop],
      changedFiles: [drop.name, 'server/modules/notes/domain/note.ts', 'app/pages/index.vue', 'docs/architecture.md'],
    })
    expect(verdict.ok).toBe(false)
    expect(verdict.forbiddenFiles).toEqual(['server/modules/notes/domain/note.ts', 'app/pages/index.vue'])
    expect(verdict.destructive[0]).toMatchObject({ file: drop.name, reason: 'drops a column' })
  })

  it('treats tests and config as code', () => {
    expect(findForbiddenFiles(['tests/unit/notes/note.test.ts', 'package.json', 'supabase/seed.sql'])).toEqual([
      'tests/unit/notes/note.test.ts',
      'package.json',
    ])
  })
})
