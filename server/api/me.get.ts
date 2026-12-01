// Who is signed in and what he may do. The UI uses it to adapt what it shows (UX only:
// every route still checks its own permission server-side).
import { requireAccess } from '../shared/http/auth'
import { defineApiHandler } from '../shared/http/define-api-handler'
import { permissionsOf } from '../modules/access/domain/permissions'

export default defineApiHandler(async (event) => {
  const access = await requireAccess(event)
  return { id: access.userId, roles: access.roles, permissions: permissionsOf(access.roles) }
})
