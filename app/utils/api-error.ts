/** Safe French message sent by the server (AppError, 4xx), or the fallback. Never shows technical details. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const data = (error as { data?: { message?: unknown, statusCode?: unknown } } | null)?.data
  const status = typeof data?.statusCode === 'number' ? data.statusCode : 0
  if (status >= 400 && status < 500 && typeof data?.message === 'string' && data.message) return data.message
  return fallback
}
