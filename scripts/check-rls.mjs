#!/usr/bin/env node
/**
 * Fails if a table created in the public schema has no `enable row level security`.
 * Without RLS, a Supabase table is readable and writable by anyone holding the public key.
 * Cross-platform, no dependency. Usage: node scripts/check-rls.mjs [migrations-dir]
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const IDENT = String.raw`(?:"[^"]+"|[a-zA-Z_][\w$]*)`
const TABLE_NAME = String.raw`((?:${IDENT}\s*\.\s*)?${IDENT})`
const CREATE_TABLE = new RegExp(String.raw`create\s+(?:unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?${TABLE_NAME}`, 'gi')
const ENABLE_RLS = new RegExp(String.raw`alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?${TABLE_NAME}\s+enable\s+row\s+level\s+security`, 'gi')

function stripComments(sql) {
  return sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
}

/** Returns "public.table" for public tables, null for other schemas. */
function publicTableName(raw) {
  const parts = raw.split('.').map(part => part.trim().replace(/^"|"$/g, '').toLowerCase())
  if (parts.length === 1) return `public.${parts[0]}`
  return parts[0] === 'public' ? `public.${parts[1]}` : null
}

export function findTablesWithoutRls(files) {
  const created = new Map()
  const protectedTables = new Set()
  for (const { name, sql } of files) {
    const clean = stripComments(sql)
    for (const match of clean.matchAll(CREATE_TABLE)) {
      const table = publicTableName(match[1])
      if (table && !created.has(table)) created.set(table, name)
    }
    for (const match of clean.matchAll(ENABLE_RLS)) {
      const table = publicTableName(match[1])
      if (table) protectedTables.add(table)
    }
  }
  return [...created].filter(([table]) => !protectedTables.has(table)).map(([table, file]) => ({ table, file }))
}

function main() {
  const dir = resolve(process.argv[2] ?? 'supabase/migrations')
  let names
  try {
    names = readdirSync(dir).filter(name => name.endsWith('.sql')).sort()
  }
  catch {
    console.log(`check-rls: no migrations directory at ${dir}, nothing to check.`)
    return
  }
  const files = names.map(name => ({ name, sql: readFileSync(join(dir, name), 'utf8') }))
  const missing = findTablesWithoutRls(files)
  if (missing.length > 0) {
    console.error('check-rls: these tables have no Row Level Security:')
    for (const { table, file } of missing) console.error(`  - ${table} (created in ${file})`)
    console.error('Add `alter table <table> enable row level security;` and policies in a NEW migration.')
    process.exit(1)
  }
  console.log(`check-rls: OK, ${files.length} migration(s) checked, every public table has RLS enabled.`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
