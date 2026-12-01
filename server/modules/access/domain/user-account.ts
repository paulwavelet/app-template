/**
 * User accounts as seen by an administrator, and the rules for inviting users and changing roles.
 * Accounts themselves (email, password, sessions, emails) belong to Supabase Auth: this module never stores them.
 * Pure TypeScript.
 */
import { z } from 'zod'
import { ForbiddenError, ValidationError } from '../../../shared/kernel/errors'
import { can, permissionsOf, toRoles, type Role } from './permissions'
import type { Access } from './access'

export type AccountStatus = 'invited' | 'active'

export interface UserAccount {
  id: string
  email: string
  roles: Role[]
  status: AccountStatus
  invitedAt: Date | null
  lastSignInAt: Date | null
}

const emailSchema = z.email()

/** Business rule: an invitation targets one valid email, compared case-insensitively. */
export function normalizeEmail(raw: string): string {
  const email = raw.trim().toLowerCase()
  if (!emailSchema.safeParse(email).success) {
    throw new ValidationError('Adresse email invalide.', { field: 'email' })
  }
  return email
}

/** An account is "invited" until its owner signs in for the first time. */
export function statusOf(account: { invitedAt: Date | null, lastSignInAt: Date | null }): AccountStatus {
  return account.invitedAt && !account.lastSignInAt ? 'invited' : 'active'
}

/**
 * Roles an actor may hand out: only roles that give no permission he does not have himself.
 * Nobody can create an account more powerful than his own.
 */
export function assignableRoles(actor: Access, roles: readonly Role[]): Role[] {
  const own = new Set(permissionsOf(actor.roles))
  return roles.filter(role => permissionsOf([role]).every(permission => own.has(permission)))
}

/**
 * Business rules for a new set of roles:
 * - at least one role, all known (a user without any role can do nothing: remove him in Supabase instead);
 * - the actor can only grant roles he could have granted himself (no privilege escalation);
 * - the actor cannot take away his own right to manage roles (the app always keeps someone able to fix roles).
 * `targetUserId` is null for a new account (invitation).
 */
export function assertValidRoleChange(actor: Access, targetUserId: string | null, requested: readonly unknown[], allRoles: readonly Role[]): Role[] {
  const roles = toRoles(requested)
  if (roles.length === 0 || roles.length !== new Set(requested).size) {
    throw new ValidationError('Choisissez au moins un rôle valide.', { field: 'roles' })
  }
  const allowed = assignableRoles(actor, allRoles)
  if (roles.some(role => !allowed.includes(role))) {
    throw new ForbiddenError('Vous ne pouvez pas donner plus de droits que les vôtres.')
  }
  if (actor.userId === targetUserId && can(actor.roles, 'access:manage-roles') && !can(roles, 'access:manage-roles')) {
    throw new ValidationError('Vous ne pouvez pas retirer votre propre droit de gérer les rôles. Demandez à un autre administrateur.', { field: 'roles' })
  }
  return roles
}
