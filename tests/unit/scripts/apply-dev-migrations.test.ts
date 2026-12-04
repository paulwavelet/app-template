import { describe, expect, it } from 'vitest'
// @ts-expect-error plain JS script without type declarations
import { applyStatement, pendingMigrations } from '../../../scripts/apply-dev-migrations.mjs'

const files = ['20261201000000_create_notes.sql', '20261202000000_add_tags.sql', '20261203000000_add_due_date.sql']

describe('apply-dev-migrations: pending migrations', () => {
  it('recognises migrations applied through the MCP (name = file name, version = time applied)', () => {
    const applied = [{ version: '20261204101500', name: '20261201000000_create_notes' }]
    expect(pendingMigrations(files, applied)).toEqual(['20261202000000_add_tags.sql', '20261203000000_add_due_date.sql'])
  })

  it('recognises migrations applied through the CLI (version = file prefix)', () => {
    const applied = [{ version: '20261201000000', name: 'create_notes' }, { version: '20261202000000', name: 'add_tags' }]
    expect(pendingMigrations(files, applied)).toEqual(['20261203000000_add_due_date.sql'])
  })

  it('applies an older migration merged after a newer one, in file order', () => {
    const applied = [{ version: '20261203000000', name: '20261203000000_add_due_date' }]
    expect(pendingMigrations([...files].reverse(), applied)).toEqual(['20261201000000_create_notes.sql', '20261202000000_add_tags.sql'])
  })

  it('returns nothing when the database is up to date', () => {
    const applied = files.map(name => ({ version: '1', name: name.replace('.sql', '') }))
    expect(pendingMigrations(files, applied)).toEqual([])
  })

  it('ignores files that are not migrations', () => {
    expect(pendingMigrations(['README.md', 'draft.sql', ...files], [])).toEqual(files)
  })
})

describe('apply-dev-migrations: statement sent', () => {
  it('runs the migration then records it, in the same request', () => {
    expect(applyStatement('20261202000000_add_tags.sql', 'alter table public.notes add column tags text[]\n')).toBe(
      'alter table public.notes add column tags text[];\n'
      + 'insert into supabase_migrations.schema_migrations (version, name, created_by) '
      + 'values (\'20261202000000\', \'20261202000000_add_tags\', \'preview.yml\') on conflict (version) do nothing;',
    )
  })

  it('keeps a migration that already ends with a semicolon', () => {
    expect(applyStatement('20261202000000_add_tags.sql', 'select 1;  \n')).toMatch(/^select 1;\ninsert/)
  })

  it('refuses an unexpected file name instead of building SQL from it', () => {
    expect(() => applyStatement('x\'; drop table a; --.sql', 'select 1')).toThrow('Unexpected migration file name')
  })
})
