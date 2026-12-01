import type { H3Event } from 'h3'
import { serverSupabaseUser } from '#supabase/server'
import { UnauthorizedError } from '../kernel/errors'
import { assertCan, assertHasAnyRole, type Access } from '../../modules/access/domain/access'
import type { Permission, Role } from '../../modules/access/domain/permissions'
import { useCases } from '../container'

declare module 'h3' {
  interface H3EventContext {
    /** Roles of the signed-in user, loaded once per request by requireAccess. */
    access?: Access
  }
}

export interface CurrentUser {
  id: string
}

/** Returns the signed-in user or throws a 401. */
export async function requireUser(event: H3Event): Promise<CurrentUser> {
  const claims = await serverSupabaseUser(event)
  if (!claims?.sub) throw new UnauthorizedError('Vous devez être connecté.')
  return { id: claims.sub }
}

/** Signed-in user + roles read from the database (never from the request). Cached for the request. */
export async function requireAccess(event: H3Event): Promise<Access> {
  if (event.context.access) return event.context.access
  const user = await requireUser(event)
  const { getAccess } = await useCases(event)
  const access = await getAccess(user.id)
  event.context.access = access
  return access
}

/**
 * Call it first in every protected route: 401 if not signed in, 403 if the permission is missing.
 * Prefer permissions over roles: the PERMISSIONS table (server/modules/access/domain/permissions.ts)
 * is the single place that says who can do what.
 */
export async function requirePermission(event: H3Event, permission: Permission): Promise<Access> {
  const access = await requireAccess(event)
  assertCan(access, permission)
  return access
}

/** 401 if not signed in, 403 unless the user has at least one of the roles. */
export async function requireRole(event: H3Event, ...roles: [Role, ...Role[]]): Promise<Access> {
  const access = await requireAccess(event)
  assertHasAnyRole(access, roles)
  return access
}
