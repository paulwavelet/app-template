/**
 * Adapter: accounts managed by Supabase Auth, through its admin API.
 * Needs a client built with the SECRET key (server only, bypasses RLS): see server/shared/container.ts.
 * Only reachable from routes that called requirePermission first.
 * Supabase sends the invitation email itself (custom SMTP in production, see docs/operations.md).
 */
import type { AuthError, SupabaseClient, User } from '@supabase/supabase-js'
import { ConflictError, DependencyError } from '../../../shared/kernel/errors'
import type { Page, PageRequest } from '../../../shared/kernel/pagination'
import type { DirectoryUser, UserDirectory } from '../domain/user-directory'

function toDate(value: string | null | undefined): Date | null {
  return value ? new Date(value) : null
}

function toDirectoryUser(user: User): DirectoryUser {
  return {
    id: user.id,
    email: user.email ?? '',
    invitedAt: toDate(user.invited_at),
    lastSignInAt: toDate(user.last_sign_in_at),
  }
}

/** Safe, user-facing messages for the errors an admin can act on. The raw error stays in `cause`. */
function toAppError(error: AuthError, fallback: string) {
  switch (error.code) {
    case 'email_exists':
    case 'user_already_exists':
      return new ConflictError('Un compte existe déjà pour cette adresse email.')
    case 'over_email_send_rate_limit':
      return new DependencyError('Trop d\'emails envoyés récemment. Réessayez dans un moment.', { cause: error.code })
    case 'email_address_not_authorized':
      return new DependencyError('L\'envoi d\'emails n\'est pas encore configuré pour cette adresse (SMTP).', { cause: error.code })
    default:
      return new DependencyError(fallback, { cause: error.code ?? error.status })
  }
}

export class SupabaseAuthUserDirectory implements UserDirectory {
  constructor(private readonly admin: SupabaseClient) {}

  /** Supabase pages by page number: the offset is rounded down to a page boundary. */
  async list(page: PageRequest): Promise<Page<DirectoryUser>> {
    const pageNumber = Math.floor(page.offset / page.limit) + 1
    const { data, error } = await this.admin.auth.admin.listUsers({ page: pageNumber, perPage: page.limit })
    if (error) throw toAppError(error, 'Impossible de charger les utilisateurs.')
    return {
      items: data.users.map(toDirectoryUser),
      total: data.total ?? data.users.length,
      limit: page.limit,
      offset: (pageNumber - 1) * page.limit,
    }
  }

  async invite(email: string, redirectTo: string): Promise<{ id: string }> {
    const { data, error } = await this.admin.auth.admin.inviteUserByEmail(email, { redirectTo })
    if (error) throw toAppError(error, 'L\'invitation n\'a pas pu être envoyée.')
    return { id: data.user.id }
  }
}
