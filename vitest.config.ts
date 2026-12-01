import { defineConfig } from 'vitest/config'

// Unit and integration tests for business code (server/modules) and scripts.
// They run in plain Node, without Nuxt: that is the point of keeping business code framework-free.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
})
