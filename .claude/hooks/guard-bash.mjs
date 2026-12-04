// Blocks dangerous shell commands. Rules mirror CLAUDE.md guardrails.
import { readInput, block, ask } from './_shared.mjs'

const input = await readInput()
const cmd = String(input?.tool_input?.command ?? '')
const has = (re) => re.test(cmd)

// Production is never touched from a session: deploys and prod migrations go through PR + CI.
if (has(/\bwrangler\b[^\n]*\bdeploy\b/)) block('No direct deploy. Production deploys run in GitHub Actions (deploy.yml) once CI is green on main after a merge.')
if (has(/\bsupabase\b[^\n]*\bdb\s+push\b/)) block('No direct `supabase db push`. Migrations reach prod through GitHub Actions (deploy.yml) after merge; apply to dev via the Supabase MCP.')
if (has(/\bsupabase\b[^\n]*\bdb\s+reset\b[^\n]*--linked/)) block('Never reset a linked (remote) database.')

// Git history and other people's work are protected.
if (has(/\bgit\s+push\b[^\n]*(--force\b|--force-with-lease\b|\s-f\b|\s\+\S)/)) block('Force push is forbidden.')
if (has(/\bgit\s+push\b[^\n]*[\s:](main|master)(\s|$)/)) block('Never push to main. Push a feature branch and open a PR.')
if (has(/--no-verify\b/)) block('Never bypass git hooks (--no-verify).')
if (has(/\bgit\s+commit\b/) && has(/\s-a\b|\s--all\b/)) ask('`git commit -a` stages every modified file. Stage files explicitly instead unless you checked `git status`.')

// Secrets and local-only working notes never reach git.
if (has(/\bgit\s+add\b[^\n]*(\.env(?!\.example)\b|\.dev\.vars|\.superpowers|docs\/superpowers)/)) block('Do not stage secrets (.env, .dev.vars) or Superpowers specs/plans (.superpowers/, docs/superpowers/). They stay local.')
if (has(/\bgit\s+add\b[^\n]*(-f\b|--force\b)/)) block('Do not force-add ignored files.')

// Reading secrets through the shell.
if (has(/\b(cat|type|less|more|head|tail|grep|sed|awk)\b[^\n]*(^|[\s/'"])\.(env|dev\.vars)(?!\.example)\b/)) block('Never read secret files (.env, .dev.vars). Ask the user to fill them himself.')

// Destructive operations need a human.
if (has(/\brm\s+(-\w*r\w*f|-\w*f\w*r)\b/)) ask('Recursive delete requested. Confirm the target is safe to delete.')
if (has(/\bgit\s+(reset\s+--hard|clean\s+-\w*f|checkout\s+--\s|restore\s)/)) ask('This discards uncommitted work. Check `git status` and confirm nothing of value is lost.')

process.exit(0)
