/** Offset pagination shared by every list use case. Pure TypeScript. */
export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

export interface PageRequest {
  limit: number
  offset: number
}

export interface Page<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

/** Clamps any requested page to safe bounds, so no caller can load an unbounded list. */
export function normalizePageRequest(input: Partial<PageRequest> = {}): PageRequest {
  const limit = Number.isInteger(input.limit) ? (input.limit as number) : DEFAULT_PAGE_SIZE
  const offset = Number.isInteger(input.offset) ? (input.offset as number) : 0
  return {
    limit: Math.min(Math.max(limit, 1), MAX_PAGE_SIZE),
    offset: Math.max(offset, 0),
  }
}
