/**
 * EXAMPLE admin use case: every user's notes.
 * Authorization is checked before calling it (route: requirePermission 'notes:read-all') and again by RLS.
 */
import { normalizePageRequest, type Page, type PageRequest } from '../../../shared/kernel/pagination'
import type { Note } from '../domain/note'
import type { NoteRepository } from '../domain/note-repository'

export function makeListAllNotes(deps: { notes: NoteRepository }) {
  return async function listAllNotes(input: { page?: Partial<PageRequest> } = {}): Promise<Page<Note>> {
    return deps.notes.listAll(normalizePageRequest(input.page))
  }
}

export type ListAllNotes = ReturnType<typeof makeListAllNotes>
