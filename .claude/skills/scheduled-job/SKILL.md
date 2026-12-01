---
name: scheduled-job
description: Use when something must run automatically on a schedule or in the background - daily tender collection (BOAMP, TED), email alert parsing, nightly sync with an external tool, reminders, cleanups, AI batch analysis. Triggers on "tous les matins", "chaque nuit", "automatiquement", "toutes les heures", "récupère tout seul", "tâche planifiée", "cron".
---

# Scheduled job (Nitro task + Cloudflare Cron Trigger)

## 1. Frame it
Ask him (French): what should happen, how often, at what local time, what result he expects to see in the app, and what should happen if it fails (who is warned). Convert the time: cron runs in **UTC** — Paris is UTC+1 in winter, UTC+2 in summer; pick the UTC hour that is acceptable all year and say so.

## 2. Architecture
- The job logic is a **use case** in `server/modules/<module>/application` (e.g. `CollectNewTenders`), depending on ports (`TenderSource`, `TenderRepository`, `TenderAnalyzer`, `Clock`). Fully testable without network.
- `server/tasks/<module>/<job-name>.ts` is **thin**: build dependencies from the composition root, generate a run id, call the use case, log the summary. No business logic in it.
- Schedule declared in `nuxt.config.ts` (`nitro.scheduledTasks`) AND in `wrangler.jsonc` `triggers.crons` — both are required and must stay identical (Nitro does not add the trigger itself). See the `notes:daily-digest` example. Tasks use `systemUseCases()` (secret key, bypasses RLS: scope every query explicitly). Check current Nitro/Cloudflare docs (context7, Cloudflare MCP) for syntax changes.
- External sources go through infrastructure adapters with Zod validation of every response (official APIs first: BOAMP, TED; platform alerts arrive by email via the Email Worker).

## 3. Reliability rules
- **Idempotent**: running twice must not duplicate anything. Use a natural dedupe key (`source` + `external_id`) with a `UNIQUE` constraint and upserts; store `last_successful_run_at` / cursor per source.
- **Bounded**: process in batches (e.g. 50 items), cap items per run, paginate source APIs. Respect Cloudflare Workers limits (CPU time per invocation, subrequests per invocation). If a run can be long or multi-step (fetch → download DCE → AI analysis per item), propose Cloudflare Workflows or Queues (Workers Paid plan) and explain the cost in French before switching.
- **Failure handling**: one failing item must not stop the run — record it with its error and continue; retry transient errors (network, 429, 5xx) with backoff and a max number of attempts; never retry validation errors.
- **AI calls**: cheap model for triage (Haiku), stronger model only on retained items (Sonnet); store the analysis with the model name and date; the AI proposes, a human validates — the job never triggers an irreversible business action.
- **Run record**: store each run (`job_runs`: id, job, started_at, finished_at, status, counts, error summary) so the app can show "dernière collecte : ce matin 6h, 37 nouveaux avis".

## 4. Logs and diagnosis
- Structured logs through the shared logger: `{ job, runId, phase, counts, durationMs }`. Never log secrets, tokens or full personal data.
- A protected **manual trigger** for testing: admin-only API route (role check server-side) that calls the same use case, or the Nitro task runner in dev. Never an unauthenticated URL.
- After deploy, check runs with the Cloudflare MCP (observability / Workers Logs): last executions, errors, duration.
- Alerting: on failure status, propose an email to the admin or a red banner in the app; agree with him on who is warned.

## 5. Tests
- Unit tests of the use case with in-memory adapters: new items inserted, duplicates ignored, one item failing does not stop the batch, limits respected, empty source.
- Adapter tests with recorded fixtures of real API responses (no live network in tests).
- Run the job locally once against the DEV database and check the inserted rows with Supabase MCP.

## 6. Document
- `docs/operations.md`: job name, schedule (UTC and Paris time), what it does, where to see runs, how to trigger it manually, what to do when it fails.

## Done when
- [ ] Use case tested (happy path, duplicates, partial failure, limits) — `npm run test` run, output read.
- [ ] Task file contains no business logic; schedule consistent between config files.
- [ ] Ran once locally against DEV; rows checked via Supabase MCP; second run creates no duplicates.
- [ ] Manual trigger is admin-only (tested with a non-admin user).
- [ ] `npm run check` passes; `docs/operations.md` updated.
