/** Port: where a user's roles are stored. Implemented by infrastructure/ adapters. */
import type { Role } from './permissions'

export interface UserRoleRepository {
  /** Roles currently granted to the user. Unknown values must be dropped by the adapter. */
  rolesOf(userId: string): Promise<Role[]>
}
