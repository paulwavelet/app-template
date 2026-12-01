/** Port: where a user's roles are stored. Implemented by infrastructure/ adapters. */
import type { Role } from './permissions'

export interface UserRoleRepository {
  /** Roles currently granted to the user. Unknown values must be dropped by the adapter. */
  rolesOf(userId: string): Promise<Role[]>
  /** Roles of several users at once (one query, no N+1). Users without roles are absent from the map. */
  rolesOfMany(userIds: readonly string[]): Promise<Map<string, Role[]>>
  /** Replaces the user's roles with exactly `roles`, atomically. */
  setRoles(userId: string, roles: readonly Role[]): Promise<void>
}
