/**
 * Access of the signed-in user, and the business checks that refuse an action.
 * Pure TypeScript: the HTTP layer only translates the errors into 401/403 responses.
 */
import { ForbiddenError } from '../../../shared/kernel/errors'
import { can, type Permission, type Role } from './permissions'

export interface Access {
  userId: string
  roles: Role[]
}

const FORBIDDEN_MESSAGE = 'Vous n\'avez pas les droits pour effectuer cette action.'

/** Throws if the user does not have the permission. Default deny: no role means no access. */
export function assertCan(access: Access, permission: Permission): void {
  if (!can(access.roles, permission)) throw new ForbiddenError(FORBIDDEN_MESSAGE)
}

/** Throws unless the user has at least one of the roles. Prefer assertCan: permissions survive role changes. */
export function assertHasAnyRole(access: Access, roles: readonly Role[]): void {
  if (!roles.some(role => access.roles.includes(role))) throw new ForbiddenError(FORBIDDEN_MESSAGE)
}
