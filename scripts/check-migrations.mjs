#!/usr/bin/env node
/**
 * Fails when a pull request ships a destructive migration together with app code (ADR 0007).
 *
 * Production applies migrations a few minutes BEFORE the new code goes live (deploy.yml), so the
 * previous code keeps running against the new schema meanwhile. Dropping, renaming or retyping a
 * column (or table) that this code still reads breaks production for those minutes. The safe way is
 * two pull requests: first the code stops using it, then, once that is live, a migration-only PR
 * removes it. This check enforces the second half: a destructive migration ships alone.
 *
 * A statement can be accepted with a `-- destructive-ok: <reason>` comment on the line before it,
 * only with the user's explicit OK (e.g. dropping a table that no released version ever used).
 *
 * Usage: node scripts/check-migrations.mjs [base-ref]   (default: origin/main; CI passes the PR base)
 * Cross-platform, no dependency.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const MIGRATIONS_DIR = 'supabase/migrations/'

// Each rule matches inside one statement (comments removed, whitespace collapsed).
const DESTRUCTIVE_RULES = [
  { label: 'drops a table', pattern: /\bdrop\s+table\b/i },
  { label: 'drops a column', pattern: /\balter\s+table\b.*\bdrop\s+(?:column\s+)?(?!constraint\b)(?!default\b)(?!not\s+null\b)(?!policy\b)(?!trigger\b)[\w"]/i },
  { label: 'renames a column or table', pattern: /\balter\s+table\b.*\brename\s+(?!constraint\b)/i },
  { label: 'changes a column type', pattern: /\balter\s+column\s+[\w"]+\s+(?:set\s+data\s+)?type\b/i },
  { label: 'makes a column mandatory (not null)', pattern: /\balter\s+column\s+[\w"]+\s+set\s+not\s+null\b/i },
  { label: 'drops a type', pattern: /\bdrop\s+type\b/i },
]

// Files a migration-only PR may still touch: the schema, its generated types, docs.
const ALLOWED_WITH_DESTRUCTIVE = [
  /^supabase\//,
  /^docs\//,
  /\.md$/,
  /(^|\/)database\.types\.ts$/,
]

const ACK = /--\s*destructive-ok:\s*\S/i

const ACK_MARK = '__destructive_ok__'

/**
 * Splits SQL into statements without comments. An acknowledgement comment sits after the previous
 * `;`, so it lands in the statement that follows it.
 */
function statements(sql) {
  const marked = sql
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map(line => (ACK.test(line) ? ` ${ACK_MARK} ` : line.replace(/--.*$/, '')))
    .join('\n')
  return marked
    .split(';')
    .map(part => part.replace(/\s+/g, ' ').trim())
    .map(text => ({ acknowledged: text.includes(ACK_MARK), text: text.replaceAll(ACK_MARK, '').trim() }))
    .filter(({ text }) => text)
}

/** Destructive statements of one migration file, without the acknowledged ones. */
export function findDestructiveStatements(sql) {
  const found = []
  for (const { text, acknowledged } of statements(sql)) {
    if (acknowledged) continue
    const rule = DESTRUCTIVE_RULES.find(({ pattern }) => pattern.test(text))
    if (rule) found.push({ statement: text, reason: rule.label })
  }
  return found
}

/** Files changed next to a destructive migration that are not allowed there. */
export function findForbiddenFiles(changedFiles) {
  return changedFiles.filter(file => !ALLOWED_WITH_DESTRUCTIVE.some(pattern => pattern.test(file)))
}

/** Full verdict for a pull request: added migrations (name + sql) and every changed file. */
export function checkPullRequest({ addedMigrations, changedFiles }) {
  const destructive = addedMigrations.flatMap(({ name, sql }) =>
    findDestructiveStatements(sql).map(found => ({ ...found, file: name })))
  if (destructive.length === 0) return { ok: true, destructive, forbiddenFiles: [] }
  const forbiddenFiles = findForbiddenFiles(changedFiles)
  return { ok: forbiddenFiles.length === 0, destructive, forbiddenFiles }
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function main() {
  const baseRef = process.argv[2] ?? 'origin/main'
  let base
  try {
    base = git(['merge-base', 'HEAD', baseRef])
  }
  catch {
    console.log(`check-migrations: ${baseRef} not found, nothing to compare with (run in a pull request).`)
    return
  }
  const diff = git(['diff', '--name-status', '--no-renames', base, 'HEAD'])
  const lines = diff ? diff.split('\n').map(line => line.split('\t')) : []
  const changedFiles = lines.map(([, file]) => file)
  const addedMigrations = lines
    .filter(([status, file]) => status === 'A' && file.startsWith(MIGRATIONS_DIR) && file.endsWith('.sql'))
    .map(([, file]) => ({ name: file, sql: readFileSync(file, 'utf8') }))

  const { ok, destructive, forbiddenFiles } = checkPullRequest({ addedMigrations, changedFiles })
  if (destructive.length === 0) {
    console.log(`check-migrations: OK, ${addedMigrations.length} new migration(s), nothing destructive.`)
    return
  }
  if (ok) {
    console.log('check-migrations: OK, destructive migration shipped alone (migrations, types and docs only):')
    for (const { file, reason } of destructive) console.log(`  - ${file}: ${reason}`)
    return
  }
  console.error('check-migrations: a destructive migration must ship in its own pull request (ADR 0007).')
  for (const { file, reason, statement } of destructive) console.error(`  - ${file}: ${reason}\n      ${statement}`)
  console.error('Files that must move to the first pull request (the code that stops using what is removed):')
  for (const file of forbiddenFiles) console.error(`  - ${file}`)
  console.error('Split it: PR 1 = code that no longer reads it; PR 2, after PR 1 is live = this migration alone.')
  process.exit(1)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
