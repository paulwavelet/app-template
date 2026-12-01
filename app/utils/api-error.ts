/**
 * Message to show after a failed API call. Server AppErrors (they carry a `data.code`) have a safe
 * French message written for the user; anything else (unexpected 500, network) gets the fallback.
 */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const body = (error as { data?: { message?: unknown, data?: { code?: unknown } } } | null)?.data
  const code = body?.data?.code
  if (typeof code === 'string' && code !== 'INTERNAL_ERROR' && typeof body?.message === 'string' && body.message) return body.message
  return fallback
}
