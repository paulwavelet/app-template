/**
 * Typed application errors. Pure TypeScript: usable from domain/ and application/.
 * The HTTP layer (server/shared/http) maps them to safe responses.
 */
export abstract class AppError extends Error {
  abstract readonly code: string

  constructor(
    message: string,
    /** Safe, user-facing details (never secrets, stack traces or raw database errors). */
    readonly details?: Record<string, unknown>,
  ) {
    super(message)
    this.name = new.target.name
  }
}

/** Input or business rule violated. */
export class ValidationError extends AppError {
  readonly code = 'VALIDATION_FAILED'
}

/** No authenticated user. */
export class UnauthorizedError extends AppError {
  readonly code = 'UNAUTHORIZED'
}

/** Authenticated, but not allowed to do this (role / ownership). */
export class ForbiddenError extends AppError {
  readonly code = 'FORBIDDEN'
}

export class NotFoundError extends AppError {
  readonly code = 'NOT_FOUND'
}

/** The action conflicts with the current state (duplicate, stale update…). */
export class ConflictError extends AppError {
  readonly code = 'CONFLICT'
}

/** An external dependency (database, third-party API) failed. Details stay in the logs. */
export class DependencyError extends AppError {
  readonly code = 'DEPENDENCY_FAILED'
}
