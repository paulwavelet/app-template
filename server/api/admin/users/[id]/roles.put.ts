// Replace a user's roles (admin page /admin/utilisateurs).
import { z } from 'zod'
import { requirePermission } from '../../../../shared/http/auth'
import { defineApiHandler } from '../../../../shared/http/define-api-handler'
import { assertSameOrigin } from '../../../../shared/http/same-origin'
import { useCases } from '../../../../shared/container'
import { getValidatedRouterParams, readValidatedJson } from '../../../../shared/http/validation'

const paramsSchema = z.object({ id: z.uuid() })
const bodySchema = z.object({ roles: z.array(z.string().max(64)).max(20) })

export default defineApiHandler(async (event, { log }) => {
  const actor = await requirePermission(event, 'access:manage-roles')
  assertSameOrigin(event)
  const { id } = getValidatedRouterParams(event, paramsSchema)
  const input = await readValidatedJson(event, bodySchema)
  const { changeUserRoles } = await useCases(event)
  const result = await changeUserRoles({ actor, userId: id, roles: input.roles })
  log.info('user.roles-changed', { userId: id, roles: result.roles, by: actor.userId })
  return result
})
