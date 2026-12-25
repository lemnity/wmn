import { ValidationError } from 'payload'
import type { CollectionBeforeChangeHook } from 'payload'

import { isEditorOrAdminUser, relId, staffMaternityId } from '@/access/roles'

/**
 * Денормализует роддом из экскурсии — по нему работают правила доступа персонала.
 * Новая заявка от пользователя всегда получает статус `new`.
 */
export const prepareExcursionRequest: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  const next = { ...data }
  const excursionId = relId(data.excursion ?? originalDoc?.excursion)

  if (excursionId !== null) {
    const excursion = await req.payload.findByID({
      id: excursionId,
      collection: 'excursions',
      depth: 0,
      overrideAccess: true,
      req,
    })
    next.maternity = relId(excursion.maternity)
  }

  const user = req.user
  const isStaff = staffMaternityId(user) !== null
  if (operation === 'create' && user && !isEditorOrAdminUser(user) && !isStaff) {
    next.status = 'new'
  }

  if (operation === 'create' && excursionId !== null && user) {
    const { totalDocs } = await req.payload.count({
      collection: 'excursion-requests',
      overrideAccess: true,
      req,
      where: {
        and: [
          { user: { equals: next.user } },
          { excursion: { equals: excursionId } },
          { status: { not_equals: 'rejected' } },
        ],
      },
    })
    if (totalDocs > 0) {
      throw new ValidationError(
        {
          collection: 'excursion-requests',
          errors: [{ path: 'excursion', message: 'Вы уже записаны на эту экскурсию.' }],
          req,
        },
        req.t,
      )
    }
  }

  return next
}
