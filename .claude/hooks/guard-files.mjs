// Protects secret files, committed migrations and tests from unsafe edits.
import { execFileSync } from 'node:child_process'
import { relative, basename } from 'node:path'
import { readInput, block, ask } from './_shared.mjs'

const input = await readInput()
const ti = input?.tool_input ?? {}
const projectDir = process.env.CLAUDE_PROJECT_DIR || input?.cwd || process.cwd()
const file = String(ti.file_path ?? '')
if (!file) process.exit(0)

const rel = relative(projectDir, file).replaceAll('\\', '/')
const name = basename(rel)

// Secrets: the user fills them himself.
if (/^\.env(\..+)?$/.test(name) && name !== '.env.example') block(`Do not write ${name}. List the variable names in .env.example and ask the user to fill his .env himself.`)
if (name === '.dev.vars') block('Do not write .dev.vars. Ask the user to fill it himself.')

// Committed migrations are immutable.
if (/^supabase\/migrations\/.+\.sql$/.test(rel)) {
  let tracked = false
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', rel], { cwd: projectDir, stdio: 'ignore' })
    tracked = true
  } catch { /* not tracked: new migration, allowed */ }
  if (tracked) block(`${rel} is already committed. Never edit an applied migration: create a new one (db-migration skill).`)
}

// Tests must not be disabled to make code pass.
if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(name)) {
  const content = [ti.content, ti.new_string, ...(Array.isArray(ti.edits) ? ti.edits.map((e) => e?.new_string) : [])]
    .filter(Boolean).join('\n')
  if (/\b(it|test|describe)\.(skip|only|todo)\b|\bx(it|describe|test)\(/.test(content)) {
    ask('This edit skips or focuses tests (.skip/.only/xit). Tests must never be disabled to make an implementation pass. Confirm this is intended and explained to the user.')
  }
}

process.exit(0)
