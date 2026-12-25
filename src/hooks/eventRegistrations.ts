import { ValidationError } from 'payload'
import type { CollectionBeforeChangeHook } from 'payload'

import { relId } from '@/access/roles'

/** Не даёт записаться на мероприятие сверх вместимости. */
export const checkEventCapacity: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  const eventId = relId(data.event)
  if (eventId === null) return data

  const event = await req.payload.findByID({ id: eventId, collection: 'events', depth: 0, overrideAccess: true, req })
  if (!event.capacity) return data

  const { totalDocs } = await req.payload.count({
    collection: 'event-registrations',
    overrideAccess: true,
    req,
    where: { event: { equals: eventId } },
  })
  if (totalDocs >= event.capacity) {
    throw new ValidationError(
      { collection: 'event-registrations', errors: [{ path: 'event', message: 'Мест на мероприятие больше нет.' }], req },
      req.t,
    )
  }
  return data
}
