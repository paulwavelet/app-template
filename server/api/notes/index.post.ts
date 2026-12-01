// EXAMPLE route — thin: check permission, validate, call one use case.
import { z } from 'zod'
import { requirePermission } from '../../shared/http/auth'
import { defineApiHandler } from '../../shared/http/define-api-handler'
import { readValidatedJson } from '../../shared/http/validation'
import { useCases } from '../../shared/container'

// Shape check only: business rules (length, blank title…) live in the domain.
const bodySchema = z.object({
  title: z.string(),
  body: z.string().optional(),
})

export default defineApiHandler(async (event, { log }) => {
  const access = await requirePermission(event, 'notes:write-own')
  const input = await readValidatedJson(event, bodySchema)
  const { createNote } = await useCases(event)
  const note = await createNote({ ownerId: access.userId, ...input })
  log.info('note.created', { noteId: note.id })
  return note
})
