#!/usr/bin/env node
/**
 * Applies the migrations of the current branch that the shared DEV database does not have yet,
 * so that the pull request preview (preview.yml) runs against the schema it expects (ADR 0007).
 *
 * Why not `supabase db push`: on DEV, Claude applies migrations through the Supabase MCP, which
 * records them as version = time applied, name = file name. The CLI matches on version = file
 * prefix, so it would try to replay every migration. This script accepts both formats.
 *
 * Talks to the Supabase Management API only (fixed host). DEV only: never give it a PROD ref.
 * Env: SUPABASE_ACCESS_TOKEN, SUPABASE_DEV_PROJECT_REF. Usage: node scripts/apply-dev-migrations.mjs
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = 'https://api.supabase.com/v1/projects'
const MIGRATIONS_DIR = 'supabase/migrations'
const FILE_NAME = /^(\d{14})_([a-z0-9_]+)\.sql$/

/**
 * Files not yet applied, in order. A file counts as applied when a history row has its full name
 * (MCP format: "20261201000000_create_notes") or its version (CLI format: "20261201000000").
 */
export function pendingMigrations(fileNames, appliedRows) {
  const names = new Set(appliedRows.map(row => row.name))
  const versions = new Set(appliedRows.map(row => row.version))
  return fileNames
    .filter(name => FILE_NAME.test(name))
    .sort()
    .filter((name) => {
      const [, version] = FILE_NAME.exec(name) ?? []
      return !names.has(name.replace(/\.sql$/, '')) && !versions.has(version)
    })
}

/** The SQL sent for one migration: its content, then its history row (same request, same failure). */
export function applyStatement(fileName, sql) {
  const match = FILE_NAME.exec(fileName)
  if (!match) throw new Error(`Unexpected migration file name: ${fileName}`)
  const [, version] = match
  const name = fileName.replace(/\.sql$/, '')
  return `${sql.trim().replace(/;?\s*$/, ';')}\n`
    + `insert into supabase_migrations.schema_migrations (version, name, created_by) `
    + `values ('${version}', '${name}', 'preview.yml') on conflict (version) do nothing;`
}

async function query(ref, token, sql) {
  const response = await fetch(`${API}/${ref}/database/query`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`Supabase API ${response.status}: ${text.slice(0, 500)}`)
  return text ? JSON.parse(text) : []
}

async function main() {
  const token = process.env.SUPABASE_ACCESS_TOKEN
  const ref = process.env.SUPABASE_DEV_PROJECT_REF
  if (!token || !ref) {
    console.log('apply-dev-migrations: SUPABASE_ACCESS_TOKEN or SUPABASE_DEV_PROJECT_REF missing, nothing applied.')
    return
  }
  const files = readdirSync(MIGRATIONS_DIR).filter(name => name.endsWith('.sql'))
  const ignored = files.filter(name => !FILE_NAME.test(name))
  for (const name of ignored) console.warn(`apply-dev-migrations: ignored (unexpected name): ${name}`)

  const applied = await query(ref, token, 'select version, name from supabase_migrations.schema_migrations')
  const pending = pendingMigrations(files, applied)
  if (pending.length === 0) {
    console.log(`apply-dev-migrations: DEV database up to date (${files.length} migration(s)).`)
    return
  }
  for (const name of pending) {
    console.log(`apply-dev-migrations: applying ${name}`)
    await query(ref, token, applyStatement(name, readFileSync(join(MIGRATIONS_DIR, name), 'utf8')))
  }
  console.log(`apply-dev-migrations: ${pending.length} migration(s) applied to the DEV database.`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`apply-dev-migrations: ${error.message}`)
    process.exit(1)
  })
}
