import { createError, type H3Error } from 'h3'
import { AppError } from '../kernel/errors'
import type { Logger } from '../logger'

const STATUS_BY_CODE: Record<string, number> = {
  VALIDATION_FAILED: 422,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  DEPENDENCY_FAILED: 502,
}

/**
 * Single place where errors become HTTP responses.
 * Known AppErrors keep their safe message; anything else becomes a generic 500
 * (the real cause only goes to the logs, never to the client).
 */
export function toHttpError(error: unknown, log: Logger): H3Error {
  if (error instanceof AppError) {
    const statusCode = STATUS_BY_CODE[error.code] ?? 400
    if (statusCode >= 500) log.error(error.message, { code: error.code, error })
    return createError({
      statusCode,
      statusMessage: error.message,
      data: { code: error.code, details: error.details },
    })
  }
  if (isH3Error(error)) return error
  log.error('Unhandled error', { error })
  return createError({
    statusCode: 500,
    statusMessage: 'Une erreur inattendue est survenue.',
    data: { code: 'INTERNAL_ERROR' },
  })
}

function isH3Error(error: unknown): error is H3Error {
  return typeof error === 'object' && error !== null && 'statusCode' in error && '__h3_error__' in error
}
