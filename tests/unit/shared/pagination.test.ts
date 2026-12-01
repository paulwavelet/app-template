import { describe, expect, it } from 'vitest'
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, normalizePageRequest } from '../../../server/shared/kernel/pagination'

describe('normalizePageRequest', () => {
  it('uses defaults when nothing is given', () => {
    expect(normalizePageRequest()).toEqual({ limit: DEFAULT_PAGE_SIZE, offset: 0 })
  })

  it.each([
    [{ limit: 0 }, 1],
    [{ limit: -3 }, 1],
    [{ limit: MAX_PAGE_SIZE + 1 }, MAX_PAGE_SIZE],
    [{ limit: 1.5 }, DEFAULT_PAGE_SIZE],
  ])('clamps limit %j to %i', (input, expected) => {
    expect(normalizePageRequest(input).limit).toBe(expected)
  })

  it('never returns a negative offset', () => {
    expect(normalizePageRequest({ offset: -10 }).offset).toBe(0)
  })
})
