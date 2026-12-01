import { beforeEach, describe, expect, it } from 'vitest'
import { makeChangeUserRoles } from '../../../server/modules/access/application/change-user-roles'
import { makeInviteUser } from '../../../server/modules/access/application/invite-user'
import { makeListUsers } from '../../../server/modules/access/application/list-users'
import type { Access } from '../../../server/modules/access/domain/access'
import { InMemoryUserDirectory } from '../../../server/modules/access/infrastructure/in-memory-user-directory'
import { InMemoryUserRoleRepository } from '../../../server/modules/access/infrastructure/in-memory-user-role-repository'
import { ConflictError, DependencyError, ForbiddenError, ValidationError } from '../../../server/shared/kernel/errors'
import { MAX_PAGE_SIZE } from '../../../server/shared/kernel/pagination'

const REDIRECT = 'https://app.example.fr/nouveau-mot-de-passe'
const admin: Access = { userId: 'admin-1', roles: ['admin'] }
const member: Access = { userId: 'member-1', roles: ['member'] }

describe('user management use cases (in-memory adapters)', () => {
  let directory: InMemoryUserDirectory
  let roles: InMemoryUserRoleRepository

  beforeEach(() => {
    directory = new InMemoryUserDirectory(() => new Date('2026-12-01T10:00:00Z'))
    roles = new InMemoryUserRoleRepository()
  })

  describe('inviteUser', () => {
    const invite = () => makeInviteUser({ directory, roles, invitationRedirectUrl: REDIRECT })

    it('sends the invitation to the normalized email, with the configured redirect, and sets the role', async () => {
      const result = await invite()({ actor: admin, email: ' Marie@Entreprise.fr ', role: 'admin' })

      expect(directory.sentInvitations).toEqual([{ email: 'marie@entreprise.fr', redirectTo: REDIRECT }])
      expect(result).toEqual({ id: 'user-1', email: 'marie@entreprise.fr', roles: ['admin'] })
      expect(await roles.rolesOf('user-1')).toEqual(['admin'])
    })

    it('replaces the default `member` role given by the database trigger', async () => {
      roles.grant('user-1', 'member')
      await invite()({ actor: admin, email: 'marie@entreprise.fr', role: 'admin' })
      expect(await roles.rolesOf('user-1')).toEqual(['admin'])
    })

    it('refuses an invalid email without sending anything', async () => {
      await expect(invite()({ actor: admin, email: 'marie', role: 'member' })).rejects.toThrow(ValidationError)
      expect(directory.sentInvitations).toEqual([])
    })

    it('refuses an unknown role without sending anything', async () => {
      await expect(invite()({ actor: admin, email: 'marie@entreprise.fr', role: 'superadmin' })).rejects.toThrow(ValidationError)
      expect(directory.sentInvitations).toEqual([])
    })

    it('refuses to create an account more powerful than the inviter\'s', async () => {
      await expect(invite()({ actor: member, email: 'marie@entreprise.fr', role: 'admin' })).rejects.toThrow(ForbiddenError)
      expect(directory.sentInvitations).toEqual([])
    })

    it('tells the admin the invitation left when only the role could not be saved', async () => {
      roles.setRoles = async () => {
        throw new Error('database down')
      }
      await expect(invite()({ actor: admin, email: 'marie@entreprise.fr', role: 'admin' })).rejects.toThrow(DependencyError)
      await expect(invite()({ actor: admin, email: 'paul@entreprise.fr', role: 'admin' })).rejects.toThrow(/Invitation envoyée/)
      expect(directory.sentInvitations.map(i => i.email)).toEqual(['marie@entreprise.fr', 'paul@entreprise.fr'])
    })

    it('reports an existing account as a conflict', async () => {
      directory.add({ id: 'u1', email: 'marie@entreprise.fr' })
      await expect(invite()({ actor: admin, email: 'MARIE@entreprise.fr', role: 'member' })).rejects.toThrow(ConflictError)
    })
  })

  describe('listUsers', () => {
    it('merges accounts with their roles and status, and says which roles the admin may hand out', async () => {
      directory
        .add({ id: 'u1', email: 'a@entreprise.fr', invitedAt: new Date(), lastSignInAt: null })
        .add({ id: 'u2', email: 'b@entreprise.fr', lastSignInAt: new Date() })
      roles.grant('u1', 'member').grant('u2', 'admin', 'member')

      const result = await makeListUsers({ directory, roles })({ actor: admin })

      expect(result.users.total).toBe(2)
      expect(result.users.items.map(u => [u.email, u.roles, u.status])).toEqual([
        ['a@entreprise.fr', ['member'], 'invited'],
        ['b@entreprise.fr', ['admin', 'member'], 'active'],
      ])
      expect(result.assignableRoles).toEqual(['admin', 'member'])
    })

    it('shows an account without any role with an empty list (it can do nothing)', async () => {
      directory.add({ id: 'u1', email: 'a@entreprise.fr' })
      const result = await makeListUsers({ directory, roles })({ actor: admin })
      expect(result.users.items[0]?.roles).toEqual([])
    })

    it('caps the page size whatever the caller asks', async () => {
      const result = await makeListUsers({ directory, roles })({ actor: admin, page: { limit: 10_000, offset: -1 } })
      expect(result.users.limit).toBe(MAX_PAGE_SIZE)
      expect(result.users.offset).toBe(0)
    })
  })

  describe('changeUserRoles', () => {
    it('replaces the roles of another user', async () => {
      roles.grant('u2', 'member')
      await makeChangeUserRoles({ roles })({ actor: admin, userId: 'u2', roles: ['admin'] })
      expect(await roles.rolesOf('u2')).toEqual(['admin'])
    })

    it('keeps the roles untouched when the change is refused', async () => {
      roles.grant(admin.userId, 'admin')
      await expect(makeChangeUserRoles({ roles })({ actor: admin, userId: admin.userId, roles: ['member'] })).rejects.toThrow(ValidationError)
      await expect(makeChangeUserRoles({ roles })({ actor: admin, userId: 'u2', roles: [] })).rejects.toThrow(ValidationError)
      expect(await roles.rolesOf(admin.userId)).toEqual(['admin'])
    })
  })
})
