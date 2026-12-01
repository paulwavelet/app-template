import { describe, expect, it } from 'vitest'
import { assertCan, assertHasAnyRole } from '../../../server/modules/access/domain/access'
import { can, isRole, permissionsOf, PERMISSIONS, ROLES, toRoles, type Permission } from '../../../server/modules/access/domain/permissions'
import { ForbiddenError } from '../../../server/shared/kernel/errors'

describe('permissions (who can do what)', () => {
  it('denies everything to a user without any role (default deny)', () => {
    for (const permission of Object.keys(PERMISSIONS) as Permission[]) {
      expect(can([], permission)).toBe(false)
    }
    expect(permissionsOf([])).toEqual([])
  })

  it('lets a member manage his own notes but not see everyone\'s', () => {
    expect(can(['member'], 'notes:read-own')).toBe(true)
    expect(can(['member'], 'notes:write-own')).toBe(true)
    expect(can(['member'], 'notes:read-all')).toBe(false)
    expect(can(['member'], 'access:manage-roles')).toBe(false)
    expect(can(['member'], 'users:manage')).toBe(false)
  })

  it('keeps account management admin-only', () => {
    expect(PERMISSIONS['users:manage']).toEqual(['admin'])
    expect(PERMISSIONS['access:manage-roles']).toEqual(['admin'])
  })

  it('gives admins every permission', () => {
    expect(permissionsOf(['admin'])).toEqual(Object.keys(PERMISSIONS))
  })

  it('combines several roles (union of their permissions)', () => {
    expect(permissionsOf(['member', 'admin'])).toEqual(permissionsOf(['admin']))
  })

  it('every permission is granted to known roles only', () => {
    for (const roles of Object.values(PERMISSIONS)) {
      for (const role of roles) expect(ROLES).toContain(role)
    }
  })
})

describe('toRoles (data coming from storage)', () => {
  it('ignores unknown or malformed roles instead of granting anything', () => {
    expect(toRoles(['member', 'superadmin', '', null, 42, 'ADMIN'])).toEqual(['member'])
  })

  it('removes duplicates', () => {
    expect(toRoles(['admin', 'admin', 'member'])).toEqual(['admin', 'member'])
  })

  it('recognizes roles exactly', () => {
    expect(isRole('admin')).toBe(true)
    expect(isRole('Admin')).toBe(false)
    expect(isRole(undefined)).toBe(false)
  })
})

describe('access checks', () => {
  const member = { userId: 'u1', roles: ['member' as const] }

  it('passes when the permission is granted', () => {
    expect(() => assertCan(member, 'notes:read-own')).not.toThrow()
  })

  it('refuses with a ForbiddenError and a safe French message', () => {
    expect(() => assertCan(member, 'notes:read-all')).toThrow(ForbiddenError)
    expect(() => assertCan(member, 'notes:read-all')).toThrow(/droits/)
  })

  it('checks roles when a route asks for a role directly', () => {
    expect(() => assertHasAnyRole(member, ['admin', 'member'])).not.toThrow()
    expect(() => assertHasAnyRole(member, ['admin'])).toThrow(ForbiddenError)
    expect(() => assertHasAnyRole({ userId: 'u2', roles: [] }, ['member'])).toThrow(ForbiddenError)
  })
})
