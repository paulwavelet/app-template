---
name: pre-merge-review
description: Use before opening a pull request or before proposing to merge one — whenever a feature or fix is "finished". Triggers on "c'est bon, on peut valider ?", "ouvre une PR", "prépare la mise en ligne", "vérifie que tout est ok", "on merge ?", "j'ai fini, relis".
---

# Pre-merge review

Nothing is "done" until it is verified for real. Run every step; report honestly what passed and what did not. Never claim a command ran if you did not run it and read its output.

## 1. What changed

- [ ] `git status` and `git diff main...HEAD --stat`, then read the full diff.
- [ ] Only intended files. Nothing from `.env`, `.dev.vars`, `.superpowers/`, local files, build output.
- [ ] No secret, token, key or password anywhere in the diff (search for `key`, `secret`, `token`, `password`, long random strings).
- [ ] No unrelated changes slipped in. If yes, ask him before keeping them.

## 2. Automated checks (run them, read the output)

- [ ] `npm run check` (lint, typecheck, check:rls, unit/integration tests).
- [ ] `npm run test:e2e`.
- [ ] Tests were not deleted, skipped (`.skip`, `.only`, `test.fixme`) or weakened to make them pass. If a test changed, explain why.
- [ ] New behaviour has tests, including error and edge cases, not only the happy path.

## 3. Database (if migrations changed)

- [ ] Migrations are new files; no applied migration was edited.
- [ ] Every new table has RLS enabled and explicit policies (`check:rls` passes).
- [ ] Constraints (not null, foreign keys, unique, checks) and indexes on foreign keys / filtered columns.
- [ ] Supabase MCP `get_advisors` (security and performance) on the **dev** project: no new warning. Fix or explain each one.
- [ ] Migration is safe on existing prod data (no data loss, default values for new not-null columns).

## 4. Security pass (OWASP Top 10, adapted)

- [ ] Every server route: input validated with Zod server-side; never trust client data.
- [ ] Every server route starts with `requirePermission(event, …)` (or `requireRole`, or `requireUser` only for truly user-agnostic routes) — grep `server/api` for routes without one. Roles come from `user_roles`, never from the request. No route relies on the UI hiding a button.
- [ ] New permissions are in `server/modules/access/domain/permissions.ts` with unit tests; tables restricted by role use `public.has_role()` in their policies.
- [ ] Authentication only through Supabase Auth (`.claude/rules/security.md` → Authentication): no password column, custom token, session cookie, user table duplicating `auth.users`, or auth email sent by the app. `auth.admin.*` and the secret key only server-side, behind `requirePermission`. Auth `redirectTo` built from `siteUrl`, never from the request.
- [ ] Injection: no SQL string concatenation; Supabase query builder or parameterised RPC only.
- [ ] XSS: no `v-html` with user or external content.
- [ ] CSRF: state-changing actions are POST/PUT/PATCH/DELETE with session protection; no GET that modifies data.
- [ ] SSRF: no fetch of user-provided URLs; external hosts allowlisted.
- [ ] Errors returned to the client are generic; details go to logs. Logs contain no secrets or unnecessary personal data.
- [ ] AI outputs never trigger actions without human validation.

## 5. Quality

- [ ] Architecture respected: domain has no framework/DB imports, routes and tasks are thin.
- [ ] No dead code, commented-out blocks, debug logs, unexplained `TODO`/hacks.
- [ ] Files and functions stay small and readable.
- [ ] Any new dependency is justified (need, maintenance, licence, size). Otherwise remove it.
- [ ] Run `/code-review` (or `superpowers:requesting-code-review`). Fix real findings; explain dismissed ones.

## 6. Docs

- [ ] Run `update-docs`. Business rules, architecture, ADR, operations and README reflect the change.

## 7. Open the PR

- [ ] Commits are atomic with English messages.
- [ ] `git push -u origin <branch>`.
- [ ] `gh pr create` with an English title and a body explaining **why** (problem, approach, trade-offs, how to test, migration notes).
- [ ] `gh pr checks --watch` until CI is green. If red: fix, push, re-check. Do not hide a failure.
- [ ] Get the preview URL: the **Preview** workflow posts it as a PR comment (`gh pr view <n> --comments`). If previews are not configured for this app (the run says so), tell him to test locally instead.

## 8. Hand over to him (French, plain words)

Send:
- what changed, in 2–4 sentences, business terms;
- the preview URL;
- a short "Comment tester" list (3–6 concrete steps with what he should see);
- any risk or trade-off he should know.

**Never merge without his explicit OK.** Merging is the `release` skill. A two-step schema change (ADR 0007) gets **one** OK for both PRs: ask it once, for both, in plain words.

## Done when

- [ ] Every check above was actually run and its output read.
- [ ] CI is green on the PR.
- [ ] He has the preview URL and the "Comment tester" list.
- [ ] Remaining doubts are stated plainly, not hidden.
