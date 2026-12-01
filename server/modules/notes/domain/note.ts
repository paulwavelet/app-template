/**
 * EXAMPLE MODULE — copy this folder to start a new module, then delete `notes`.
 *
 * Domain layer: entities and business rules in plain TypeScript.
 * No framework, no database, no HTTP. Testable in isolation.
 */
import { ValidationError } from '../../../shared/kernel/errors'

export const NOTE_TITLE_MAX_LENGTH = 120
export const NOTE_BODY_MAX_LENGTH = 5000

export interface Note {
  id: string
  ownerId: string
  title: string
  body: string
  createdAt: Date
}

/** What a user submits; the domain turns it into a valid NewNote or refuses it. */
export interface NoteDraft {
  ownerId: string
  title: string
  body?: string
}

export type NewNote = Omit<Note, 'id' | 'createdAt'>

/**
 * Business rule: a note has a non-blank title (max 120 chars, trimmed)
 * and an optional body (max 5000 chars).
 */
export function createNewNote(draft: NoteDraft): NewNote {
  const title = draft.title.trim()
  const body = (draft.body ?? '').trim()

  if (!draft.ownerId) throw new ValidationError('Une note doit avoir un propriétaire.')
  if (title.length === 0) throw new ValidationError('Le titre est obligatoire.', { field: 'title' })
  if (title.length > NOTE_TITLE_MAX_LENGTH) {
    throw new ValidationError(`Le titre ne doit pas dépasser ${NOTE_TITLE_MAX_LENGTH} caractères.`, { field: 'title' })
  }
  if (body.length > NOTE_BODY_MAX_LENGTH) {
    throw new ValidationError(`Le texte ne doit pas dépasser ${NOTE_BODY_MAX_LENGTH} caractères.`, { field: 'body' })
  }

  return { ownerId: draft.ownerId, title, body }
}
