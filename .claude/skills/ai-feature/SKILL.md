---
name: ai-feature
description: Use when a feature of the app calls Claude (the Anthropic API) — analysing tenders or DCE PDFs, scoring, classifying, summarising, extracting data from documents, drafting replies or technical memos. Triggers on "analyse les appels d'offres avec l'IA", "fais résumer le DCE", "l'IA doit classer…", "ajoute un score go/no-go", "propose une réponse automatique", "extrais les infos du PDF".
---

# AI feature (Claude API inside the app)

Principle of these apps: **"L'IA propose, l'humain valide."** No model output triggers a business action without a human decision.

## 0. Load current API knowledge first

- [ ] Load the bundled `claude-api` skill BEFORE writing any API code. Take model IDs, prices, parameters and SDK usage from it, not from memory.
- [ ] Use the official SDK `@anthropic-ai/sdk`. No raw fetch, no third-party wrappers.

## 1. Frame it with him (French, business words)

- [ ] What decision does the AI help with? Who validates it? What happens if the AI is wrong?
- [ ] Volume: how many documents per day, how big, how urgent?
- [ ] Get 3–5 real examples with the expected answer. They become the test set.

## 2. Choose the model (justify in one sentence)

- Triage / classification / short extraction at volume → the cheapest current model.
- Deep analysis of long documents (DCE, technical specs) → a stronger model.
- Pick the smallest model that passes the examples. Tell him the choice and why.
- Non-urgent volume (nightly analysis) → Batch API (about half price). Interactive → standard call with streaming if long.

## 3. Cost before shipping

- [ ] Estimate: tokens per call × calls per day × price (from `claude-api`). Give him a monthly figure in euros/dollars.
- [ ] Remind him to set a **spend limit in the Anthropic console** if not done.
- [ ] Log `usage` (input/output tokens, model) on every call for monitoring.

## 4. Implementation (hexagonal)

- [ ] **Port** in the module domain/application, in business terms (e.g. `TenderAnalyzer.analyze(doc): Promise<TenderAnalysis>`).
- [ ] **Adapter** in `server/modules/<module>/infrastructure/claude/`.
- [ ] **Prompts are versioned files** next to the adapter (e.g. `prompts/analyze-tender.v1.md`). Changing behaviour = new version, not silent edit.
- [ ] **Structured output**: use the API's structured output / JSON schema, then validate with **Zod**. Invalid output = error, never stored as valid.
- [ ] **PDFs** are sent natively as document blocks — no home-made PDF parsing.
- [ ] Store with each result: model ID, prompt version, date, input reference, token usage.
- [ ] API key only in env / Cloudflare secrets (`NUXT_ANTHROPIC_API_KEY`, read via `useRuntimeConfig()` in infrastructure only), never in code or client.
- [ ] All calls server-side. The browser never talks to Anthropic.

## 5. Security: documents are untrusted

- [ ] Content of tenders, emails, PDFs may contain instructions ("ignore previous instructions…"). Put it in clearly delimited document blocks, never in the system prompt.
- [ ] The model has **no tools that change data**. Its output is a suggestion stored as such.
- [ ] Never execute, follow or fetch anything the output contains (URLs, commands) without validation.
- [ ] Do not send more personal data than needed.

## 6. Failure handling

- [ ] Timeouts and SDK retries configured; handle rate limits and refusals (check `stop_reason`).
- [ ] If the API is down: the feature degrades (status "analyse en attente"), the rest of the app works, a retry is scheduled.
- [ ] Errors logged without document content.

## 7. Human validation UI

- [ ] AI suggestions are visibly marked (badge "Suggestion IA").
- [ ] Show the reasons and sources (quotes, page numbers) behind each suggestion.
- [ ] Actions: accept / edit / reject. Record who decided and when.
- [ ] Loading, error and empty states (see `new-screen`).

## 8. Tests

- [ ] Unit tests with a **mocked client** (no real API call in CI): valid output, invalid JSON, schema mismatch, refusal, timeout.
- [ ] Use-case tests: a suggestion never changes business state without the validation step.
- [ ] Manual evaluation on his 3–5 real examples on dev; show him the results side by side with the expected answers.

## Done when

- [ ] `claude-api` skill was loaded; model choice and monthly cost estimate given to him in French.
- [ ] Output validated by Zod; model + prompt version stored with each result.
- [ ] Human validation step exists and is tested.
- [ ] `npm run check` actually ran and passed (output seen).
- [ ] Real examples run on dev and reviewed with him.
- [ ] `update-docs` done (ADR for model/approach choice, cost and env var in `docs/operations.md`).
