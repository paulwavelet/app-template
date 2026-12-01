/**
 * Admin use case: replace a user's roles.
 * Authorization: route requirePermission 'access:manage-roles', business rules in the domain, RLS in the database.
 */
import type { Access } from '../domain/access'
import { ROLES, type Role } from '../domain/permissions'
import { assertValidRoleChange } from '../domain/user-account'
import type { UserRoleRepository } from '../domain/user-role-repository'

export function makeChangeUserRoles(deps: { roles: UserRoleRepository }) {
  return async function changeUserRoles(input: { actor: Access, userId: string, roles: readonly string[] }): Promise<{ userId: string, roles: Role[] }> {
    const roles = assertValidRoleChange(input.actor, input.userId, input.roles, ROLES)
    await deps.roles.setRoles(input.userId, roles)
    return { userId: input.userId, roles }
  }
}

export type ChangeUserRoles = ReturnType<typeof makeChangeUserRoles>
