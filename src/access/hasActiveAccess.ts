import type { PayloadRequest } from 'payload'

import { isEditorOrAdminUser } from './roles'

const CONTEXT_KEY = 'wmnHasActiveAccess'

/**
 * Есть ли у текущего пользователя действующий платный доступ (коллекция accesses).
 * Результат кэшируется в req.context на время запроса.
 */
export const hasActiveAccess = async (req: PayloadRequest): Promise<boolean> => {
  const { user } = req
  if (!user) return false
  if (isEditorOrAdminUser(user)) return true

  const cached = req.context[CONTEXT_KEY]
  if (typeof cached === 'boolean') return cached

  const result = await req.payload.count({
    collection: 'accesses',
    overrideAccess: true,
    req,
    where: {
      and: [{ user: { equals: user.id } }, { validUntil: { greater_than: new Date().toISOString() } }],
    },
  })
  const active = result.totalDocs > 0
  req.context[CONTEXT_KEY] = active
  return active
}
