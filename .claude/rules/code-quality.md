# Code quality and maintainability

- Follow TypeScript, Vue and Nuxt conventions (Nuxt auto-imports in `app/` and `server/api`, composables `useX`, components PascalCase, files kebab-case unless the framework says otherwise).
- DRY, KISS, YAGNI. Readability and simplicity over cleverness.
- Strict typing: `strict` on, no `any` (use `unknown` + narrowing), no non-null assertions without a comment explaining why it is safe. Types for Supabase rows are generated, not hand-written.
- Keep things small: functions ~30 lines, files ~200 lines, components ~150 lines. Split before it hurts.
- No dead code, no commented-out code, no leftover `console.log`, no `TODO` without an explanation and a reason it cannot be done now. No hack without a comment saying why.
- Prefer native framework features (Nuxt, Nuxt UI, Nitro, Supabase) over custom abstractions.
- Name things in business terms (`Tender`, `qualifyTender`), not technical ones (`DataManager`, `handleStuff`).
- Comments explain *why*, never *what*.
- `npm run lint` and `npm run typecheck` must pass with zero errors before any commit.
