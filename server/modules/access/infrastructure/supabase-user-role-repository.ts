/**
 * Adapter: roles in `public.user_roles`, with the signed-in user's session.
 * RLS applies: a user reads his own roles; only admins read everyone's and change them.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../../../app/types/database.types'
import { DependencyError } from '../../../shared/kernel/errors'
import { toRoles, type Role } from '../domain/permissions'
import type { UserRoleRepository } from '../domain/user-role-repository'

export class SupabaseUserRoleRepository implements UserRoleRepository {
  constructor(private readonly db: SupabaseClient<Database>) {}

  async rolesOf(userId: string): Promise<Role[]> {
    const { data, error } = await this.db.from('user_roles').select('role').eq('user_id', userId)
    if (error) throw new DependencyError('Impossible de vérifier vos droits.', { cause: error.code })
    return toRoles(data.map(row => row.role))
  }

  async rolesOfMany(userIds: readonly string[]): Promise<Map<string, Role[]>> {
    const result = new Map<string, Role[]>()
    if (userIds.length === 0) return result
    const { data, error } = await this.db.from('user_roles').select('user_id, role').in('user_id', [...userIds])
    if (error) throw new DependencyError('Impossible de charger les rôles.', { cause: error.code })
    for (const row of data) {
      const roles = toRoles([...(result.get(row.user_id) ?? []), row.role])
      result.set(row.user_id, roles)
    }
    return result
  }

  /** One transaction in the database (public.set_user_roles), checked by the user_roles RLS policies. */
  async setRoles(userId: string, roles: readonly Role[]): Promise<void> {
    const { error } = await this.db.rpc('set_user_roles', { target_user: userId, new_roles: [...roles] })
    if (error) throw new DependencyError('Impossible d\'enregistrer les rôles.', { cause: error.code })
  }
}
