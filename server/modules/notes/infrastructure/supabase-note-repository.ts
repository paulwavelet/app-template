/** Adapter: implements the NoteRepository port with Supabase (Postgres). */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../../../app/types/database.types'
import { DependencyError } from '../../../shared/kernel/errors'
import type { Page, PageRequest } from '../../../shared/kernel/pagination'
import type { NewNote, Note } from '../domain/note'
import type { NoteRepository } from '../domain/note-repository'

type NoteRow = Database['public']['Tables']['notes']['Row']

const COLUMNS = 'id, owner_id, title, body, created_at'

function toNote(row: NoteRow): Note {
  return { id: row.id, ownerId: row.owner_id, title: row.title, body: row.body, createdAt: new Date(row.created_at) }
}

export class SupabaseNoteRepository implements NoteRepository {
  constructor(private readonly db: SupabaseClient<Database>) {}

  async listByOwner(ownerId: string, page: PageRequest): Promise<Page<Note>> {
    const { data, count, error } = await this.db
      .from('notes')
      .select(COLUMNS, { count: 'exact' })
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false })
      .range(page.offset, page.offset + page.limit - 1)
    if (error) throw new DependencyError('Impossible de charger les notes.', { cause: error.code })
    return { items: data.map(toNote), total: count ?? 0, ...page }
  }

  /** RLS still applies: only users with the admin role get other users' notes (policy notes_select_admin). */
  async listAll(page: PageRequest): Promise<Page<Note>> {
    const { data, count, error } = await this.db
      .from('notes')
      .select(COLUMNS, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page.offset, page.offset + page.limit - 1)
    if (error) throw new DependencyError('Impossible de charger les notes.', { cause: error.code })
    return { items: data.map(toNote), total: count ?? 0, ...page }
  }

  async create(newNote: NewNote): Promise<Note> {
    const { data, error } = await this.db
      .from('notes')
      .insert({ owner_id: newNote.ownerId, title: newNote.title, body: newNote.body })
      .select(COLUMNS)
      .single()
    if (error) throw new DependencyError('Impossible d\'enregistrer la note.', { cause: error.code })
    return toNote(data)
  }

  async countCreatedSince(since: Date): Promise<number> {
    const { count, error } = await this.db
      .from('notes')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', since.toISOString())
    if (error) throw new DependencyError('Impossible de compter les notes.', { cause: error.code })
    return count ?? 0
  }
}
