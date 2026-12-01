import { describe, expect, it } from 'vitest'
import { createNewNote, NOTE_BODY_MAX_LENGTH, NOTE_TITLE_MAX_LENGTH } from '../../../server/modules/notes/domain/note'
import { ValidationError } from '../../../server/shared/kernel/errors'

describe('createNewNote (business rule)', () => {
  it('trims the title and the body', () => {
    expect(createNewNote({ ownerId: 'u1', title: '  Chantier A  ', body: ' ok ' }))
      .toEqual({ ownerId: 'u1', title: 'Chantier A', body: 'ok' })
  })

  it('defaults the body to an empty string', () => {
    expect(createNewNote({ ownerId: 'u1', title: 'T' }).body).toBe('')
  })

  it.each(['', '   ', '\n\t'])('refuses a blank title (%j)', (title) => {
    expect(() => createNewNote({ ownerId: 'u1', title })).toThrow(ValidationError)
  })

  it('accepts a title of exactly the max length', () => {
    expect(createNewNote({ ownerId: 'u1', title: 'a'.repeat(NOTE_TITLE_MAX_LENGTH) }).title).toHaveLength(NOTE_TITLE_MAX_LENGTH)
  })

  it('refuses a title one character over the max length', () => {
    expect(() => createNewNote({ ownerId: 'u1', title: 'a'.repeat(NOTE_TITLE_MAX_LENGTH + 1) })).toThrow(/120/)
  })

  it('refuses a body over the max length', () => {
    expect(() => createNewNote({ ownerId: 'u1', title: 'T', body: 'a'.repeat(NOTE_BODY_MAX_LENGTH + 1) })).toThrow(ValidationError)
  })

  it('refuses a note without owner', () => {
    expect(() => createNewNote({ ownerId: '', title: 'T' })).toThrow(ValidationError)
  })
})
