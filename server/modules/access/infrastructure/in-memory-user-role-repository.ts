/** Adapter used by tests: same contract as the Supabase adapter, no network. */
import { toRoles, type Role } from '../domain/permissions'
import type { UserRoleRepository } from '../domain/user-role-repository'

export class InMemoryUserRoleRepository implements UserRoleRepository {
  private readonly rolesByUser = new Map<string, unknown[]>()

  /** Accepts raw values on purpose, to test that unknown roles are ignored. */
  grant(userId: string, ...roles: unknown[]): this {
    this.rolesByUser.set(userId, [...(this.rolesByUser.get(userId) ?? []), ...roles])
    return this
  }

  async rolesOf(userId: string): Promise<Role[]> {
    return toRoles(this.rolesByUser.get(userId) ?? [])
  }
}
