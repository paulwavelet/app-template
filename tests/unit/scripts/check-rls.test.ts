import { describe, expect, it } from 'vitest'
// @ts-expect-error plain JS script without type declarations
import { findTablesWithoutRls } from '../../../scripts/check-rls.mjs'

const file = (sql: string, name = '001.sql') => ({ name, sql })

describe('check-rls', () => {
  it('passes when RLS is enabled', () => {
    expect(findTablesWithoutRls([file('create table public.a (id int); alter table public.a enable row level security;')])).toEqual([])
  })

  it('flags a public table without RLS', () => {
    expect(findTablesWithoutRls([file('create table a (id int);')])).toEqual([{ table: 'public.a', file: '001.sql' }])
  })

  it('accepts RLS enabled in a later migration', () => {
    expect(findTablesWithoutRls([
      file('create table if not exists "public"."A" (id int);', '001.sql'),
      file('alter table only public."A" enable row level security;', '002.sql'),
    ])).toEqual([])
  })

  it('ignores tables outside the public schema', () => {
    expect(findTablesWithoutRls([file('create table private.audit (id int);')])).toEqual([])
  })

  it('ignores commented-out statements', () => {
    expect(findTablesWithoutRls([file('create table b (id int);\n-- alter table b enable row level security;')]))
      .toEqual([{ table: 'public.b', file: '001.sql' }])
  })
})
