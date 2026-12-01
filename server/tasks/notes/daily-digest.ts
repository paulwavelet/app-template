// EXAMPLE scheduled task — thin: call one use case, log the result.
// Scheduled in nuxt.config.ts (nitro.scheduledTasks) + wrangler.jsonc (triggers.crons).
// Run it by hand in dev: open http://localhost:3000/_nitro/tasks/notes:daily-digest
import { systemUseCases } from '../../shared/container'
import { logger } from '../../shared/logger'

export default defineTask({
  meta: {
    name: 'notes:daily-digest',
    description: 'Counts the notes created in the last 24 hours (example task).',
  },
  async run() {
    const log = logger.child({ task: 'notes:daily-digest' })
    try {
      const digest = await systemUseCases().buildDailyDigest()
      log.info('task.succeeded', { notesCreated: digest.notesCreated, since: digest.since.toISOString() })
      return { result: digest }
    }
    catch (error) {
      log.error('task.failed', { error })
      throw error
    }
  },
})
