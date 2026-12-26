import { ValidationError } from 'payload'
import type { CollectionBeforeChangeHook, CollectionSlug, Where } from 'payload'

import { relId } from '@/access/roles'

/**
 * Запрещает создание второй записи с теми же значениями полей `fields`
 * (например, повторная запись на мероприятие).
 */
export const preventDuplicate =
  (collection: CollectionSlug, fields: string[], message: string): CollectionBeforeChangeHook =>
  async ({ data, operation, req }) => {
    if (operation !== 'create') return data
    const and: Where[] = fields.map((field) => ({ [field]: { equals: relId(data[field]) ?? data[field] } }))
    const { totalDocs } = await req.payload.count({ collection, overrideAccess: true, req, where: { and } })
    if (totalDocs > 0) {
      throw new ValidationError({ collection, errors: [{ path: fields[fields.length - 1], message }], req }, req.t)
    }
    return data
  }
