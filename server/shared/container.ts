/**
 * Composition root: the only place that knows which adapter implements which port.
 * Routes and tasks ask for use cases here; business code never builds its own dependencies.
 */
import type { H3Event } from 'h3'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { serverSupabaseClient } from '#supabase/server'
import { useRuntimeConfig } from '#imports'
import type { Database } from '../../app/types/database.types'
import { systemClock } from './kernel/clock'
import { makeGetAccess } from '../modules/access/application/get-access'
import { SupabaseUserRoleRepository } from '../modules/access/infrastructure/supabase-user-role-repository'
import { makeBuildDailyDigest } from '../modules/notes/application/build-daily-digest'
import { makeCreateNote } from '../modules/notes/application/create-note'
import { makeListAllNotes } from '../modules/notes/application/list-all-notes'
import { makeListNotes } from '../modules/notes/application/list-notes'
import { SupabaseNoteRepository } from '../modules/notes/infrastructure/supabase-note-repository'

function buildUseCases(db: SupabaseClient<Database>) {
  const notes = new SupabaseNoteRepository(db)
  const roles = new SupabaseUserRoleRepository(db)
  return {
    getAccess: makeGetAccess({ roles }),
    listAllNotes: makeListAllNotes({ notes }),
    listNotes: makeListNotes({ notes }),
    createNote: makeCreateNote({ notes }),
    buildDailyDigest: makeBuildDailyDigest({ notes, clock: systemClock }),
  }
}

/**
 * Use cases acting on behalf of the signed-in user.
 * The Supabase client carries the user's session, so Row Level Security applies.
 */
export async function useCases(event: H3Event) {
  return buildUseCases(await serverSupabaseClient<Database>(event))
}

/**
 * Use cases for scheduled tasks (no user). Uses the secret key, which BYPASSES Row Level Security:
 * only call it from server/tasks, never from an API route.
 */
export function systemUseCases() {
  const config = useRuntimeConfig()
  const secretKey = config.supabase.secretKey
  if (!secretKey) throw new Error('Missing NUXT_SUPABASE_SECRET_KEY for scheduled tasks.')
  const db = createClient<Database>(config.public.supabase.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  return buildUseCases(db)
}
