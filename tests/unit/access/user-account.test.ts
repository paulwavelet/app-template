import { describe, expect, it } from 'vitest'
import type { Access } from '../../../server/modules/access/domain/access'
import { ROLES } from '../../../server/modules/access/domain/permissions'
import { assertValidRoleChange, assignableRoles, normalizeEmail, statusOf } from '../../../server/modules/access/domain/user-account'
import { ForbiddenError, ValidationError } from '../../../server/shared/kernel/errors'

const admin: Access = { userId: 'admin-1', roles: ['admin'] }
const member: Access = { userId: 'member-1', roles: ['member'] }

describe('normalizeEmail', () => {
  it('trims and lowercases a valid email', () => {
    expect(normalizeEmail('  Paul.Dupont@Entreprise.FR ')).toBe('paul.dupont@entreprise.fr')
  })

  it.each(['', '   ', 'paul', 'paul@', '@entreprise.fr', 'paul dupont@entreprise.fr'])('refuses %j', (raw) => {
    expect(() => normalizeEmail(raw)).toThrow(ValidationError)
  })
})

describe('statusOf', () => {
  it('is "invited" until the first sign-in', () => {
    expect(statusOf({ invitedAt: new Date(), lastSignInAt: null })).toBe('invited')
  })

  it('is "active" once signed in, or for an account created without invitation', () => {
    expect(statusOf({ invitedAt: new Date(), lastSignInAt: new Date() })).toBe('active')
    expect(statusOf({ invitedAt: null, lastSignInAt: null })).toBe('active')
  })
})

describe('assignableRoles (no privilege escalation)', () => {
  it('lets an admin hand out every role', () => {
    expect(assignableRoles(admin, ROLES)).toEqual([...ROLES])
  })

  it('never lets someone hand out a role with more rights than his own', () => {
    expect(assignableRoles(member, ROLES)).toEqual(['member'])
    expect(assignableRoles({ userId: 'x', roles: [] }, ROLES)).toEqual([])
  })
})

describe('assertValidRoleChange', () => {
  it('returns the roles when the change is allowed', () => {
    expect(assertValidRoleChange(admin, 'u2', ['member'], ROLES)).toEqual(['member'])
    expect(assertValidRoleChange(admin, 'u2', ['admin', 'member'], ROLES)).toEqual(['admin', 'member'])
  })

  it('refuses an empty list (an account always keeps at least one role)', () => {
    expect(() => assertValidRoleChange(admin, 'u2', [], ROLES)).toThrow(ValidationError)
  })

  it('refuses unknown or malformed roles instead of silently dropping them', () => {
    expect(() => assertValidRoleChange(admin, 'u2', ['superadmin'], ROLES)).toThrow(ValidationError)
    expect(() => assertValidRoleChange(admin, 'u2', ['member', 'superadmin'], ROLES)).toThrow(ValidationError)
    expect(() => assertValidRoleChange(admin, 'u2', [null], ROLES)).toThrow(ValidationError)
  })

  it('refuses to grant a role more powerful than the actor\'s', () => {
    expect(() => assertValidRoleChange(member, 'u2', ['admin'], ROLES)).toThrow(ForbiddenError)
  })

  it('refuses that an admin removes his own right to manage roles', () => {
    expect(() => assertValidRoleChange(admin, admin.userId, ['member'], ROLES)).toThrow(ValidationError)
    expect(assertValidRoleChange(admin, admin.userId, ['admin', 'member'], ROLES)).toEqual(['admin', 'member'])
  })

  it('lets an admin demote another admin', () => {
    expect(assertValidRoleChange(admin, 'admin-2', ['member'], ROLES)).toEqual(['member'])
  })
})
