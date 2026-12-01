/** Adapter used by tests: same contract as the Supabase Auth adapter, no network, no email. */
import { ConflictError } from '../../../shared/kernel/errors'
import type { Page, PageRequest } from '../../../shared/kernel/pagination'
import type { DirectoryUser, UserDirectory } from '../domain/user-directory'

export class InMemoryUserDirectory implements UserDirectory {
  readonly users: DirectoryUser[] = []
  /** Invitations "sent", to assert on them in tests. */
  readonly sentInvitations: { email: string, redirectTo: string }[] = []

  constructor(private readonly now: () => Date = () => new Date()) {}

  add(user: Partial<DirectoryUser> & { id: string, email: string }): this {
    this.users.push({ invitedAt: null, lastSignInAt: null, ...user })
    return this
  }

  async list(page: PageRequest): Promise<Page<DirectoryUser>> {
    return { items: this.users.slice(page.offset, page.offset + page.limit), total: this.users.length, ...page }
  }

  async invite(email: string, redirectTo: string): Promise<{ id: string }> {
    if (this.users.some(user => user.email === email)) throw new ConflictError('Un compte existe déjà pour cette adresse email.')
    const id = `user-${this.users.length + 1}`
    this.users.push({ id, email, invitedAt: this.now(), lastSignInAt: null })
    this.sentInvitations.push({ email, redirectTo })
    return { id }
  }
}
