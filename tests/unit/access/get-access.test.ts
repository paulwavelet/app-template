import { describe, expect, it } from 'vitest'
import { makeGetAccess } from '../../../server/modules/access/application/get-access'
import { assertCan } from '../../../server/modules/access/domain/access'
import { InMemoryUserRoleRepository } from '../../../server/modules/access/infrastructure/in-memory-user-role-repository'
import { ForbiddenError, UnauthorizedError } from '../../../server/shared/kernel/errors'

// Mirrors what requirePermission does in a route: load access, then check the permission.
async function attempt(roles: InMemoryUserRoleRepository, userId: string | null, permission: 'notes:read-own' | 'notes:read-all') {
  const access = await makeGetAccess({ roles })(userId)
  assertCan(access, permission)
  return access
}

describe('getAccess + permission check (401 / 403 / allowed)', () => {
  it('refuses an anonymous visitor with UnauthorizedError (401)', async () => {
    await expect(attempt(new InMemoryUserRoleRepository(), null, 'notes:read-own')).rejects.toThrow(UnauthorizedError)
  })

  it('refuses a signed-in user without the permission with ForbiddenError (403)', async () => {
    const roles = new InMemoryUserRoleRepository().grant('u1', 'member')
    await expect(attempt(roles, 'u1', 'notes:read-all')).rejects.toThrow(ForbiddenError)
  })

  it('refuses a signed-in user who has no role at all', async () => {
    await expect(attempt(new InMemoryUserRoleRepository(), 'u1', 'notes:read-own')).rejects.toThrow(ForbiddenError)
  })

  it('allows a user with the right role, and returns his roles', async () => {
    const roles = new InMemoryUserRoleRepository().grant('u1', 'admin')
    await expect(attempt(roles, 'u1', 'notes:read-all')).resolves.toEqual({ userId: 'u1', roles: ['admin'] })
  })

  it('does not let an unknown role stored in the database grant access', async () => {
    const roles = new InMemoryUserRoleRepository().grant('u1', 'superadmin')
    await expect(attempt(roles, 'u1', 'notes:read-all')).rejects.toThrow(ForbiddenError)
  })
})
