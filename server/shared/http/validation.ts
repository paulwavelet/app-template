import { getQuery, getRouterParams, readBody, type H3Event } from 'h3'
import type { z } from 'zod'
import { ValidationError } from '../kernel/errors'

/** Server-side validation of untrusted input. Never trust what the browser sends. */
function parse<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input)
  if (!result.success) {
    throw new ValidationError('Les données envoyées sont invalides.', {
      issues: result.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message })),
    })
  }
  return result.data
}

export async function readValidatedJson<S extends z.ZodType>(event: H3Event, schema: S): Promise<z.infer<S>> {
  return parse(schema, await readBody(event))
}

export function getValidatedQueryParams<S extends z.ZodType>(event: H3Event, schema: S): z.infer<S> {
  return parse(schema, getQuery(event))
}

export function getValidatedRouterParams<S extends z.ZodType>(event: H3Event, schema: S): z.infer<S> {
  return parse(schema, getRouterParams(event))
}
