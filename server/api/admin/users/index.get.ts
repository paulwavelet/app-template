// Accounts of the app with their roles (admin page /admin/utilisateurs).
import { z } from 'zod'
import { requirePermission } from '../../../shared/http/auth'
import { defineApiHandler } from '../../../shared/http/define-api-handler'
import { getValidatedQueryParams } from '../../../shared/http/validation'
import { userManagementUseCases } from '../../../shared/container'

const querySchema = z.object({
  limit: z.coerce.number().int().optional(),
  offset: z.coerce.number().int().optional(),
})

export default defineApiHandler(async (event) => {
  const actor = await requirePermission(event, 'users:manage')
  const page = getValidatedQueryParams(event, querySchema)
  const { listUsers } = await userManagementUseCases(event)
  return listUsers({ actor, page })
})
