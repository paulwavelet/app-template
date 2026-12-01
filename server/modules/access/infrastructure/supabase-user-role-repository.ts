/** Adapter: reads roles from `public.user_roles` (RLS lets a user read his own roles). */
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
}
