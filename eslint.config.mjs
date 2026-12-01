// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

/**
 * Architecture boundaries (hexagonal / clean architecture).
 * Business code (domain + application) must stay independent of the framework,
 * the database and external services. These rules make `npm run lint` fail otherwise.
 */
const frameworkMessage = 'Business code must not depend on the framework, the database client or external services. Define a port (interface) in domain/ and implement it in infrastructure/.'
const frameworkImports = [
  { group: ['nuxt', 'nuxt/*', 'h3', 'nitropack', 'nitropack/*', 'vue', '@supabase/*', '@nuxtjs/*', 'wrangler'], message: frameworkMessage },
  // Nuxt/Nitro virtual modules (#imports, #supabase/server…). A regex, because `#` starts a comment in glob patterns.
  { regex: '^#', message: frameworkMessage },
]

export default withNuxt(
  {
    files: ['server/modules/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...frameworkImports,
          { group: ['**/application/**', '**/application', '**/infrastructure/**', '**/infrastructure'], message: 'domain/ must not import from application/ or infrastructure/.' },
          { group: ['**/shared/http/**', '**/shared/logger*', '**/shared/container*'], message: 'domain/ may only use server/shared/kernel.' },
        ],
      }],
    },
  },
  {
    files: ['server/modules/*/application/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...frameworkImports,
          { group: ['**/infrastructure/**', '**/infrastructure'], message: 'application/ must depend on ports (domain/), not on adapters (infrastructure/).' },
          { group: ['**/shared/http/**', '**/shared/container*'], message: 'application/ must not depend on HTTP or the composition root.' },
        ],
      }],
    },
  },
  {
    // HTTP routes and tasks stay thin: no direct database access, go through a use case.
    files: ['server/api/**/*.ts', 'server/tasks/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@supabase/*'], message: 'Routes and tasks must call a use case (server/shared/container.ts), not the database directly.' },
          { regex: '^#supabase/', message: 'Routes and tasks must call a use case (server/shared/container.ts), not the database directly.' },
          { group: ['**/infrastructure/**'], message: 'Routes and tasks get their dependencies from server/shared/container.ts.' },
        ],
      }],
    },
  },
)
