/**
 * Loads what the signed-in user is allowed to do.
 * Roles always come from storage, never from the request: the browser cannot grant itself a role.
 */
import { UnauthorizedError } from '../../../shared/kernel/errors'
import type { Access } from '../domain/access'
import type { UserRoleRepository } from '../domain/user-role-repository'

export function makeGetAccess(deps: { roles: UserRoleRepository }) {
  return async function getAccess(userId: string | null | undefined): Promise<Access> {
    if (!userId) throw new UnauthorizedError('Vous devez être connecté.')
    return { userId, roles: await deps.roles.rolesOf(userId) }
  }
}

export type GetAccess = ReturnType<typeof makeGetAccess>
