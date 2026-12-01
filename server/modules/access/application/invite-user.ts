/**
 * Admin use case: invite someone by email with a role.
 * Supabase Auth creates the account and sends the email; the invited person chooses his password
 * on the page behind `redirectTo`. The redirect URL comes from configuration, never from the request.
 */
import { DependencyError } from '../../../shared/kernel/errors'
import type { Access } from '../domain/access'
import { ROLES, type Role } from '../domain/permissions'
import { assertValidRoleChange, normalizeEmail } from '../domain/user-account'
import type { UserDirectory } from '../domain/user-directory'
import type { UserRoleRepository } from '../domain/user-role-repository'

export function makeInviteUser(deps: { directory: UserDirectory, roles: UserRoleRepository, invitationRedirectUrl: string }) {
  return async function inviteUser(input: { actor: Access, email: string, role: string }): Promise<{ id: string, email: string, roles: Role[] }> {
    const email = normalizeEmail(input.email)
    // Checked before sending anything, so a refused role never leaves a half-created account.
    const roles = assertValidRoleChange(input.actor, null, [input.role], ROLES)
    const { id } = await deps.directory.invite(email, deps.invitationRedirectUrl)
    // A database trigger already gave `member` to the new account; set the chosen role instead.
    try {
      await deps.roles.setRoles(id, roles)
    }
    catch {
      // The email is already sent: say so, so the admin fixes the role instead of inviting again.
      throw new DependencyError('Invitation envoyée, mais le rôle n\'a pas pu être enregistré. Modifiez-le dans la liste des comptes.', { userId: id })
    }
    return { id, email, roles }
  }
}

export type InviteUser = ReturnType<typeof makeInviteUser>
