# Tests and reliability

## Pyramid
- **Unit (Vitest)**: domain rules and use cases, with in-memory adapters. Fast, no network, no database. Most tests live here.
- **Integration (Vitest)**: adapters against recorded fixtures (external APIs) or the dev database when needed; API routes with their validation and auth.
- **End-to-end (Playwright)**: the main user paths of each screen.

## Rules
- TDD (red → green → refactor) for business rules and use cases; use `superpowers:test-driven-development`.
- Test edge cases, errors and unexpected inputs, not only the happy path: empty lists, limits, invalid data, missing permissions, external API failures, duplicates.
- **Never delete, skip (`.skip`, `.only`, `xit`), or weaken a test to make an implementation pass.** If a test is wrong, explain why to the user and get his OK before changing it.
- A feature is never done without verification: `npm run check` + `npm run test:e2e` actually run and green, plus a Playwright MCP walkthrough for UI changes (`superpowers:verification-before-completion`).
- After any significant change, run the whole suite to catch regressions, not only the new tests.
- CI runs lint, typecheck, RLS check, unit tests, build and e2e on every PR commit and on every merge to `main`. A red CI blocks the merge.
- Never claim a test passed without having run it in this session.
