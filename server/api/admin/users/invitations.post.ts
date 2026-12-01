// Invite someone by email with a role. Supabase Auth creates the account and sends the email.
import { z } from 'zod'
import { requirePermission } from '../../../shared/http/auth'
import { defineApiHandler } from '../../../shared/http/define-api-handler'
import { assertSameOrigin } from '../../../shared/http/same-origin'
import { readValidatedJson } from '../../../shared/http/validation'
import { userManagementUseCases } from '../../../shared/container'

// Shape check only: email format and allowed roles are business rules (domain).
const bodySchema = z.object({
  email: z.string().max(320),
  role: z.string().max(64),
})

export default defineApiHandler(async (event, { log }) => {
  const actor = await requirePermission(event, 'users:manage')
  assertSameOrigin(event)
  const input = await readValidatedJson(event, bodySchema)
  const { inviteUser } = await userManagementUseCases(event)
  const invited = await inviteUser({ actor, ...input })
  // No email in the logs (personal data): the user id is enough to investigate.
  log.info('user.invited', { userId: invited.id, roles: invited.roles, by: actor.userId })
  return invited
})
