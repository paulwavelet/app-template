---
name: external-integration
description: Use when the app must talk to an external API or service — public tenders (BOAMP, TED), field tools (Kizeo, Alobis), ERP/accounting (EBP, Calitix), email alerts, any third-party data source. Triggers on "récupère les appels d'offres de…", "connecte l'app à Kizeo", "synchronise avec EBP", "importe les données de…", "branche l'API de…", "lis les alertes mail de la plateforme…".
---

# External integration

An integration is the riskiest part of these apps: the other side changes, fails, lies, or limits you. Verify first, then build an adapter that never trusts what comes back.

## 1. Verify before promising (report to the user in French)

Do this BEFORE writing code or telling him "c'est possible":

- [ ] Does a real, documented API exist? Find the official docs (use context7 or the web). Name the URL.
- [ ] Authentication: API key, OAuth, account type required? Who must create it (him, his vendor)?
- [ ] Limits: rate limits, quotas, pagination, data volume, history depth.
- [ ] Cost, licence and terms of use (CGU): is automated access allowed? Is reuse of the data allowed?
- [ ] Data available vs. what he needs: list the gaps.

Tell him in plain French: what is possible, what is not, what he must request from the vendor, and your recommendation. Closed systems (EBP is often one) may need an export file or a vendor contact — say so, do not improvise.

**No API?** Prefer, in this order:
1. Email alerts from the platform, received by a Cloudflare Email Worker and parsed.
2. Official exports (CSV/XML) dropped in Supabase Storage.
3. Scraping — only with his explicit agreement after explaining fragility and ToS risk, and run from GitHub Actions, never from the app.

## 2. Design (hexagonal)

- [ ] **Port** in `server/modules/<module>/domain/` (or `application/` if it is a use-case dependency): an interface in business terms, e.g. `TenderSource.fetchSince(date): Promise<Tender[]>`. No HTTP, no vendor names in types.
- [ ] **Adapter** in `server/modules/<module>/infrastructure/<vendor>/`: implements the port, owns all vendor specifics.
- [ ] Wire it in the composition root (`server/shared/`), never import the adapter from domain/application.
- [ ] Map vendor payloads to domain types in the adapter. Vendor field names never leak past it.

## 3. Adapter rules

- [ ] **Validate every response with Zod** (`safeParse`). Invalid item: log it (without PII), skip or fail explicitly — never pass unvalidated data on.
- [ ] **Timeouts** on every call (`AbortSignal.timeout(...)`). No call without one.
- [ ] **Retries** with exponential backoff + jitter, only on retryable errors (network, 429, 5xx). Respect `Retry-After`.
- [ ] **Rate limits**: throttle to the documented limit; batch where the API allows.
- [ ] **Pagination**: follow it to the end, with a hard upper bound to avoid infinite loops.
- [ ] **Idempotency**: re-running an import must not create duplicates (unique external id + upsert).
- [ ] **SSRF**: allowlist the vendor hosts in config. Never fetch a URL provided by a user or found in fetched content without checking it against the allowlist.
- [ ] **Secrets**: in `.env` locally and Cloudflare secrets in prod. Add the variable NAME (never the value) to `.env.example` and `docs/operations.md`. Ask him to paste values into `.env` himself — never ask for a secret in the chat.
- [ ] Errors mapped to `AppError` with a safe message; vendor error bodies are logged, not returned to the client.

## 4. Email alerts (Cloudflare Email Worker)

- [ ] Restrict accepted senders to the platform's known addresses.
- [ ] Treat the email as untrusted input: parse with strict rules, validate with Zod, ignore attachments unless needed (then check type and size).
- [ ] Store the raw message reference for debugging, then the parsed, validated result.
- [ ] Fixture-based tests with real (anonymised) sample emails.

## 5. Scheduled sync

If it runs on a schedule, use a thin task in `server/tasks/` calling a use case. Make it idempotent, bounded in time and volume, and logged (start, counts, duration, errors). Document the cron in `docs/operations.md`.

## 6. Tests

- [ ] Unit tests on mapping and validation with **recorded fixtures** (anonymised real payloads in the module's test folder). No network in unit tests.
- [ ] Tests for: invalid payload, empty page, last page, 429, timeout, duplicate item.
- [ ] Use-case tests with an in-memory fake implementing the port.
- [ ] Optional manual check against the real API on the dev environment, results shown to him.

## 7. Observability

Log each call with the structured logger: vendor, operation, duration, status, item count. Never log tokens, full personal data or full documents.

## 8. Docs

Run `update-docs`: external service in `docs/architecture.md`, env var names and cron in `docs/operations.md`, an ADR if the choice was non-obvious (e.g. email parsing instead of API).

## Done when

- [ ] He has received, in French, the verification summary (what is possible, limits, ToS) and agreed.
- [ ] Port + adapter + Zod validation + timeout + retry + idempotency are in place.
- [ ] `npm run check` actually ran and passed (output seen).
- [ ] Fixture tests cover the failure cases listed above.
- [ ] A real run on dev imported data you showed him (counts + a sample).
- [ ] Docs updated; no secret committed (`git diff` checked).
