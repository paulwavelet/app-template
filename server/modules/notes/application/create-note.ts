import { createNewNote, type Note, type NoteDraft } from '../domain/note'
import type { NoteRepository } from '../domain/note-repository'

export function makeCreateNote(deps: { notes: NoteRepository }) {
  return async function createNote(draft: NoteDraft): Promise<Note> {
    const newNote = createNewNote(draft)
    return deps.notes.create(newNote)
  }
}

export type CreateNote = ReturnType<typeof makeCreateNote>
