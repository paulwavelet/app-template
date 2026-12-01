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
import { makeChangeUserRoles } from '../modules/access/application/change-user-roles'
import { makeGetAccess } from '../modules/access/application/get-access'
import { makeInviteUser } from '../modules/access/application/invite-user'
import { makeListUsers } from '../modules/access/application/list-users'
import { SupabaseAuthUserDirectory } from '../modules/access/infrastructure/supabase-auth-user-directory'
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
    changeUserRoles: makeChangeUserRoles({ roles }),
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
 * Account management (admin page /admin/utilisateurs). Two clients on purpose:
 * - Supabase Auth admin API with the SECRET key (list accounts, send invitations): RLS cannot express it;
 * - roles with the signed-in admin's session, so the user_roles RLS policies still apply.
 * Call it only AFTER requirePermission(event, 'users:manage').
 */
export async function userManagementUseCases(event: H3Event) {
  const config = useRuntimeConfig(event)
  const directory = new SupabaseAuthUserDirectory(createAdminClient())
  const roles = new SupabaseUserRoleRepository(await serverSupabaseClient<Database>(event))
  return {
    listUsers: makeListUsers({ directory, roles }),
    inviteUser: makeInviteUser({
      directory,
      roles,
      // From configuration only, never from the request (no open redirect).
      invitationRedirectUrl: new URL('/nouveau-mot-de-passe', config.public.siteUrl).toString(),
    }),
  }
}

/** Supabase client with the secret key: BYPASSES Row Level Security. Server only. */
function createAdminClient() {
  const config = useRuntimeConfig()
  const secretKey = config.supabase.secretKey
  if (!secretKey) throw new Error('Missing NUXT_SUPABASE_SECRET_KEY.')
  return createClient<Database>(config.public.supabase.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

/**
 * Use cases for scheduled tasks (no user). Uses the secret key, which BYPASSES Row Level Security:
 * only call it from server/tasks, never from an API route.
 */
export function systemUseCases() {
  return buildUseCases(createAdminClient())
}
