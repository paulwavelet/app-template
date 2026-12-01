/** Adapter used by tests: same contract as the Supabase adapter, no network. */
import type { Page, PageRequest } from '../../../shared/kernel/pagination'
import type { NewNote, Note } from '../domain/note'
import type { NoteRepository } from '../domain/note-repository'

export class InMemoryNoteRepository implements NoteRepository {
  private readonly notes: Note[] = []

  constructor(private readonly now: () => Date = () => new Date()) {}

  async listByOwner(ownerId: string, page: PageRequest): Promise<Page<Note>> {
    const owned = this.notes
      .filter(note => note.ownerId === ownerId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    return { items: owned.slice(page.offset, page.offset + page.limit), total: owned.length, ...page }
  }

  async listAll(page: PageRequest): Promise<Page<Note>> {
    const all = [...this.notes].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    return { items: all.slice(page.offset, page.offset + page.limit), total: all.length, ...page }
  }

  async create(newNote: NewNote): Promise<Note> {
    const note: Note = { ...newNote, id: crypto.randomUUID(), createdAt: this.now() }
    this.notes.push(note)
    return note
  }

  async countCreatedSince(since: Date): Promise<number> {
    return this.notes.filter(note => note.createdAt >= since).length
  }
}
