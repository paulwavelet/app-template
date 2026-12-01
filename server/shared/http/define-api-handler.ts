import { defineEventHandler, type EventHandlerRequest, type H3Event } from 'h3'
import { createLogger, type Logger } from '../logger'
import { toHttpError } from './errors'

export interface ApiContext {
  log: Logger
}

/**
 * Wrap every API route with this instead of defineEventHandler:
 * it gives a request-scoped logger and centralizes error handling.
 */
export function defineApiHandler<T>(
  handler: (event: H3Event<EventHandlerRequest>, ctx: ApiContext) => Promise<T>,
) {
  return defineEventHandler(async (event) => {
    const log = createLogger({ requestId: crypto.randomUUID(), method: event.method, path: event.path })
    try {
      return await handler(event, { log })
    }
    catch (error) {
      throw toHttpError(error, log)
    }
  })
}
