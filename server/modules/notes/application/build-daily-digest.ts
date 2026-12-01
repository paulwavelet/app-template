import type { Clock } from '../../../shared/kernel/clock'
import type { NoteRepository } from '../domain/note-repository'

export interface DailyDigest {
  since: Date
  notesCreated: number
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000

/** Use case run by a cron (server/tasks/notes/daily-digest.ts). */
export function makeBuildDailyDigest(deps: { notes: NoteRepository, clock: Clock }) {
  return async function buildDailyDigest(): Promise<DailyDigest> {
    const since = new Date(deps.clock.now().getTime() - ONE_DAY_MS)
    return { since, notesCreated: await deps.notes.countCreatedSince(since) }
  }
}
