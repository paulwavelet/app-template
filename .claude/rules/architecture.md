# Architecture and software design

Goal: explicit, modular, evolvable code. No over-engineering.

## Principles
- Industry-standard clean architecture. Reference concepts: DDD, Clean / Hexagonal (Ports & Adapters) / Onion / Layered architecture, SOLID, Separation of Concerns, Dependency Inversion. Modular monolith by default, never microservices. CQRS only when reads and writes genuinely diverge.
- **Business code is isolated** from application code, infrastructure and external dependencies. It must not depend on Nuxt, Nitro/h3, Supabase, Cloudflare, the Claude SDK or any external service.
- Prefer the simplest structure that keeps these boundaries. A module with one entity and two use cases does not need factories, buses or generic repositories.

## Layout
```
app/                         UI only (pages, components, composables). Talks to server/api.
server/api/                  thin HTTP routes: Zod validation, auth/role check, call ONE use case, map errors
server/tasks/                thin scheduled tasks: call ONE use case
server/modules/<module>/
  domain/                    entities, value objects, business rules, ports (interfaces). Pure TS.
  application/               use cases (commands / queries). Depend on domain + ports only.
  infrastructure/            adapters implementing ports: Supabase repositories, API clients, Claude API, prompts
server/shared/               logger, AppError + central error handler, composition root (dependency wiring)
supabase/migrations/         versioned SQL migrations
```

## Dependency rule
- `domain` imports nothing outside its own module's domain (Zod allowed for value validation).
- `application` imports `domain` only. Never `infrastructure`, never framework code.
- `infrastructure` implements domain ports; it may import framework and SDKs.
- `server/api` and `server/tasks` get use cases from the composition root; they never instantiate adapters themselves.
- Modules talk to each other through their application layer (a use case or a query), never by reaching into another module's tables or infrastructure.
- These rules are enforced by ESLint (`no-restricted-imports`). Never disable that rule to make code compile: fix the design.

## When adding a module
Copy the `notes` example module, rename, keep the same layering. Document the module in `docs/architecture.md`.
