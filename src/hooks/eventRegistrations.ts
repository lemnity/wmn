import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { ValidationError } from 'payload'
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  PayloadRequest,
} from 'payload'

import { isAdminUser, relId } from '@/access/roles'
import { registrationBlock, type RegistrationBlock } from '@/lib/events'

/** Пространство ключей advisory-lock для мероприятий (у экскурсий — 7101). */
const EVENT_LOCK_NS = 7102

export const EVENT_REGISTRATION_ERRORS: Record<RegistrationBlock | 'cancelPast', string> = {
  already: 'Вы уже записаны на это мероприятие.',
  full: 'Мест на мероприятие больше нет.',
  past: 'Это мероприятие уже прошло.',
  paid: 'Запись на платные мероприятия скоро откроется.',
  cancelPast: 'Мероприятие уже прошло — запись отменить нельзя.',
}

function fail(req: PayloadRequest, message: string): never {
  throw new ValidationError(
    { collection: 'event-registrations', errors: [{ path: 'event', message }], req },
    req.t,
  )
}

/**
 * Сериализует запись на одно мероприятие: без блокировки две одновременные заявки на последнее место
 * (или два клика одной пользовательницы) обе увидели бы «можно» и прошли.
 * Блокировка транзакционная — снимается при commit/rollback операции Payload.
 * Дубли дополнительно запрещает уникальный индекс (user, event) в БД.
 */
async function lockEvent(req: PayloadRequest, eventId: number | string): Promise<void> {
  if (!req.transactionID) return
  const adapter = req.payload.db as unknown as PostgresAdapter
  const session = adapter.sessions?.[String(await req.transactionID)]
  if (!session) return
  await session.db.execute(
    sql`select pg_advisory_xact_lock(${EVENT_LOCK_NS}::int, ${Number(eventId)}::int)`,
  )
}

/**
 * Перед созданием записи: мероприятие в будущем, пользовательница ещё не записана, места есть,
 * мероприятие бесплатное. Платные записи создаёт только сервер вместе с платежом (поле payment,
 * пишет admin/Local API) — оплата появится в конце проекта.
 */
export const checkEventRegistration: CollectionBeforeChangeHook = async ({
  data,
  operation,
  req,
}) => {
  if (operation !== 'create') return data
  const eventId = relId(data.event)
  if (eventId === null) return data

  await lockEvent(req, eventId)

  const event = await req.payload.findByID({
    id: eventId,
    collection: 'events',
    depth: 0,
    overrideAccess: true,
    req,
  })
  const userId = relId(data.user)

  const [{ totalDocs: taken }, mine] = await Promise.all([
    req.payload.count({
      collection: 'event-registrations',
      overrideAccess: true,
      req,
      where: { event: { equals: eventId } },
    }),
    userId === null
      ? Promise.resolve({ totalDocs: 0 })
      : req.payload.count({
          collection: 'event-registrations',
          overrideAccess: true,
          req,
          where: { and: [{ event: { equals: eventId } }, { user: { equals: userId } }] },
        }),
  ])

  const block = registrationBlock({
    startsAt: event.startsAt,
    price: event.price ?? 0,
    capacity: event.capacity,
    taken,
    alreadyRegistered: mine.totalDocs > 0,
  })
  // Сервер (оплата, сиды, админка) может записать на платное мероприятие — но не сверх мест и не дважды.
  const trusted = !req.user || isAdminUser(req.user)
  if (block === 'paid' && trusted) {
    const left = event.capacity ? event.capacity - taken : null
    if (left !== null && left <= 0) fail(req, EVENT_REGISTRATION_ERRORS.full)
    return data
  }
  if (block) fail(req, EVENT_REGISTRATION_ERRORS[block])
  return data
}

/** Отменить можно только запись на будущее мероприятие (admin — любую). */
export const checkEventRegistrationDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (!req.user || isAdminUser(req.user)) return
  const reg = await req.payload.findByID({
    collection: 'event-registrations',
    id,
    depth: 1,
    overrideAccess: true,
    req,
  })
  const event = typeof reg.event === 'object' ? reg.event : null
  if (event && new Date(event.startsAt).getTime() <= Date.now())
    fail(req, EVENT_REGISTRATION_ERRORS.cancelPast)
}
