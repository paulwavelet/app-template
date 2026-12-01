import { beforeEach, describe, expect, it } from 'vitest'
import { makeBuildDailyDigest } from '../../../server/modules/notes/application/build-daily-digest'
import { makeCreateNote } from '../../../server/modules/notes/application/create-note'
import { makeListAllNotes } from '../../../server/modules/notes/application/list-all-notes'
import { makeListNotes } from '../../../server/modules/notes/application/list-notes'
import { InMemoryNoteRepository } from '../../../server/modules/notes/infrastructure/in-memory-note-repository'
import { MAX_PAGE_SIZE } from '../../../server/shared/kernel/pagination'

describe('notes use cases (with the in-memory adapter)', () => {
  let current: Date
  let notes: InMemoryNoteRepository

  beforeEach(() => {
    current = new Date('2026-12-01T10:00:00Z')
    notes = new InMemoryNoteRepository(() => current)
  })

  it('creates then lists only the owner\'s notes, newest first', async () => {
    const createNote = makeCreateNote({ notes })
    await createNote({ ownerId: 'u1', title: 'first' })
    current = new Date('2026-12-01T11:00:00Z')
    await createNote({ ownerId: 'u1', title: 'second' })
    await createNote({ ownerId: 'u2', title: 'someone else' })

    const page = await makeListNotes({ notes })({ ownerId: 'u1' })

    expect(page.total).toBe(2)
    expect(page.items.map(note => note.title)).toEqual(['second', 'first'])
  })

  it('does not store an invalid note', async () => {
    await expect(makeCreateNote({ notes })({ ownerId: 'u1', title: ' ' })).rejects.toThrow()
    expect((await makeListNotes({ notes })({ ownerId: 'u1' })).total).toBe(0)
  })

  it('caps the page size whatever the caller asks', async () => {
    const page = await makeListNotes({ notes })({ ownerId: 'u1', page: { limit: 10_000, offset: -5 } })
    expect(page.limit).toBe(MAX_PAGE_SIZE)
    expect(page.offset).toBe(0)
  })

  it('counts notes created in the last 24 hours for the daily digest', async () => {
    const createNote = makeCreateNote({ notes })
    current = new Date('2026-11-29T10:00:00Z')
    await createNote({ ownerId: 'u1', title: 'old' })
    current = new Date('2026-12-01T09:00:00Z')
    await createNote({ ownerId: 'u1', title: 'recent' })

    const clock = { now: () => new Date('2026-12-01T10:00:00Z') }
    const digest = await makeBuildDailyDigest({ notes, clock })()

    expect(digest.notesCreated).toBe(1)
  })

  it('lists every user\'s notes for the admin use case, newest first and paginated', async () => {
    const createNote = makeCreateNote({ notes })
    await createNote({ ownerId: 'u1', title: 'a' })
    current = new Date('2026-12-01T11:00:00Z')
    await createNote({ ownerId: 'u2', title: 'b' })

    const page = await makeListAllNotes({ notes })({ page: { limit: 1 } })

    expect(page.total).toBe(2)
    expect(page.items.map(note => note.title)).toEqual(['b'])
  })
})
