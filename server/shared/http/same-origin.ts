import { getRequestHeader, getRequestURL, type H3Event } from 'h3'
import { ForbiddenError } from '../kernel/errors'

/**
 * CSRF defence in depth for sensitive state-changing routes (on top of SameSite session cookies):
 * a browser always sends `Origin` on POST/PUT/PATCH/DELETE; refuse it when it is another site.
 */
export function assertSameOrigin(event: H3Event): void {
  const origin = getRequestHeader(event, 'origin')
  if (!origin) return
  let originHost: string
  try {
    originHost = new URL(origin).host
  }
  catch {
    throw new ForbiddenError('Requête refusée.')
  }
  if (originHost !== getRequestURL(event).host) throw new ForbiddenError('Requête refusée.')
}
