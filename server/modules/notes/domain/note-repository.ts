/**
 * Port: what the business needs from storage, expressed in business terms.
 * Implemented by infrastructure/ adapters (Supabase in production, in-memory in tests).
 */
import type { Page, PageRequest } from '../../../shared/kernel/pagination'
import type { NewNote, Note } from './note'

export interface NoteRepository {
  listByOwner(ownerId: string, page: PageRequest): Promise<Page<Note>>
  /** Every user's notes. Only reachable through a use case guarded by the `notes:read-all` permission. */
  listAll(page: PageRequest): Promise<Page<Note>>
  create(note: NewNote): Promise<Note>
  countCreatedSince(since: Date): Promise<number>
}
