/**
 * Admin use case: the accounts of the app with their roles.
 * Authorization is checked before calling it (route: requirePermission 'users:manage').
 */
import { normalizePageRequest, type Page, type PageRequest } from '../../../shared/kernel/pagination'
import type { Access } from '../domain/access'
import { ROLES, type Role } from '../domain/permissions'
import { assignableRoles, statusOf, type UserAccount } from '../domain/user-account'
import type { UserDirectory } from '../domain/user-directory'
import type { UserRoleRepository } from '../domain/user-role-repository'

export interface UserListing {
  users: Page<UserAccount>
  /** Roles the current admin may hand out (invitation form, role editing). */
  assignableRoles: Role[]
}

export function makeListUsers(deps: { directory: UserDirectory, roles: UserRoleRepository }) {
  return async function listUsers(input: { actor: Access, page?: Partial<PageRequest> }): Promise<UserListing> {
    const page = await deps.directory.list(normalizePageRequest(input.page))
    const rolesByUser = await deps.roles.rolesOfMany(page.items.map(user => user.id))
    return {
      users: {
        ...page,
        items: page.items.map(user => ({ ...user, roles: rolesByUser.get(user.id) ?? [], status: statusOf(user) })),
      },
      assignableRoles: assignableRoles(input.actor, ROLES),
    }
  }
}

export type ListUsers = ReturnType<typeof makeListUsers>
