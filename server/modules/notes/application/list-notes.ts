/** Application layer: one use case = one thing a user (or a cron) wants to do. */
import { normalizePageRequest, type Page, type PageRequest } from '../../../shared/kernel/pagination'
import type { Note } from '../domain/note'
import type { NoteRepository } from '../domain/note-repository'

export interface ListNotesInput {
  ownerId: string
  page?: Partial<PageRequest>
}

export function makeListNotes(deps: { notes: NoteRepository }) {
  return async function listNotes(input: ListNotesInput): Promise<Page<Note>> {
    return deps.notes.listByOwner(input.ownerId, normalizePageRequest(input.page))
  }
}

export type ListNotes = ReturnType<typeof makeListNotes>
