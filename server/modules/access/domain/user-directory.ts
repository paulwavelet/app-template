/**
 * Port: the accounts known to the authentication service (Supabase Auth).
 * Implemented server-side with admin rights; only reachable behind requirePermission.
 */
import type { Page, PageRequest } from '../../../shared/kernel/pagination'

export interface DirectoryUser {
  id: string
  email: string
  invitedAt: Date | null
  lastSignInAt: Date | null
}

export interface UserDirectory {
  list(page: PageRequest): Promise<Page<DirectoryUser>>
  /**
   * Creates the account and has the authentication service email an invitation link
   * pointing to `redirectTo`. Throws ConflictError if an account already exists for this email.
   */
  invite(email: string, redirectTo: string): Promise<{ id: string }>
}
