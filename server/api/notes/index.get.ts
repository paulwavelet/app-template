// EXAMPLE route — thin: check permission, validate, call one use case.
import { z } from 'zod'
import { requirePermission } from '../../shared/http/auth'
import { defineApiHandler } from '../../shared/http/define-api-handler'
import { getValidatedQueryParams } from '../../shared/http/validation'
import { useCases } from '../../shared/container'

const querySchema = z.object({
  limit: z.coerce.number().int().optional(),
  offset: z.coerce.number().int().optional(),
})

export default defineApiHandler(async (event) => {
  const access = await requirePermission(event, 'notes:read-own')
  const page = getValidatedQueryParams(event, querySchema)
  const { listNotes } = await useCases(event)
  return listNotes({ ownerId: access.userId, page })
})
