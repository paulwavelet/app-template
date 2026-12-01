// EXAMPLE admin route: copy this pattern for anything restricted to a role.
// The permission check is the security boundary; hiding the link in the UI is only comfort.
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
  await requirePermission(event, 'notes:read-all')
  const page = getValidatedQueryParams(event, querySchema)
  const { listAllNotes } = await useCases(event)
  return listAllNotes({ page })
})
