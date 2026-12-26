import type { Where } from 'payload'

import {
  type EventAudience,
  type EventFilters,
  type RegistrationBlock,
  matchesEventFilters,
  registrationBlock,
  SLUG_RE,
  seatsLeft,
  visibleForStage,
} from '@/lib/events'
import type { Event, User } from '@/payload-types'

import { todayLocalDay, toLocalDateTime, toLocalDay } from './dates'
import { getPayloadClient, publicRead } from './payload'

/**
 * События, карточка мероприятия и записи на мероприятия. Модуль только для сервера.
 * Мероприятия читаем с правами гостя; записи — от имени пользовательницы (access коллекции).
 * Число занятых мест — публичная информация, считаем его с overrideAccess, но наружу отдаём только число.
 */

export type EventView = {
  id: string
  slug: string
  title: string
  type: Event['type']
  audience: EventAudience
  /** ISO c +05:00. */
  startsAt: string
  /** `YYYY-MM-DD` по Челябинску. */
  day: string
  place: string
  isOnline: boolean
  price: number
  capacity: number | null
  /** null — без ограничения мест. */
  seatsLeft: number | null
  accessDiscountPercent: number | null
  description?: string
  externalUrl?: string
  maternity?: { name: string; slug: string }
}

export type EventDetailView = EventView & {
  /** Запись текущей пользовательницы, если есть. */
  myRegistrationId?: string
  /** Почему нельзя записаться; null — можно. */
  block: RegistrationBlock | null
}

export type MyEventRegistrationView = {
  id: string
  eventTitle: string
  eventSlug?: string
  /** ISO c +05:00. */
  startsAt: string
  place: string
  isPast: boolean
  canCancel: boolean
}

async function takenByEvent(ids: number[]): Promise<Map<number, number>> {
  const map = new Map<number, number>()
  if (ids.length === 0) return map
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'event-registrations',
    where: { event: { in: ids } },
    depth: 0,
    limit: 10000,
    pagination: false,
    select: { event: true },
    overrideAccess: true,
  })
  for (const d of docs) {
    const id = typeof d.event === 'object' ? d.event.id : d.event
    map.set(id, (map.get(id) ?? 0) + 1)
  }
  return map
}

function toView(e: Event, taken: number): EventView {
  const maternity = typeof e.maternity === 'object' && e.maternity ? e.maternity : null
  return {
    id: String(e.id),
    slug: e.slug ?? String(e.id),
    title: e.title,
    type: e.type,
    audience: (e.audience ?? 'all') as EventAudience,
    startsAt: toLocalDateTime(e.startsAt),
    day: toLocalDay(e.startsAt),
    place: e.place,
    isOnline: Boolean(e.isOnline),
    price: e.price ?? 0,
    capacity: e.capacity ?? null,
    seatsLeft: seatsLeft(e.capacity, taken),
    accessDiscountPercent: e.accessDiscountPercent ?? null,
    description: e.description?.trim() || undefined,
    externalUrl: e.externalUrl || undefined,
    maternity: maternity ? { name: maternity.name, slug: maternity.slug } : undefined,
  }
}

/**
 * Будущие мероприятия по дате. `stage` прячет то, что не подходит этапу (после родов — без «подготовки
 * к родам»); фильтры афиши применяются после подсчёта мест (фильтр «есть места» зависит от записей).
 */
export async function listUpcomingEvents(
  opts: { filters?: EventFilters; stage?: 'pregnant' | 'postpartum' | null; limit?: number } = {},
): Promise<EventView[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'events',
    where: { startsAt: { greater_than: new Date().toISOString() } },
    sort: 'startsAt',
    depth: 1,
    limit: 200,
    pagination: false,
    ...publicRead,
  })
  const taken = await takenByEvent(docs.map((d) => d.id))
  const list = docs
    .map((d) => toView(d, taken.get(d.id) ?? 0))
    .filter((e) => visibleForStage(e.audience, opts.stage ?? null))
    .filter((e) => matchesEventFilters(e, opts.filters ?? {}))
  return opts.limit ? list.slice(0, opts.limit) : list
}

/** Карточка по slug. Прошедшие тоже открываются (ссылка из «Моих записей»), но записаться нельзя. */
export async function getEventBySlug(
  slug: string,
  user: User | null,
): Promise<EventDetailView | null> {
  if (!SLUG_RE.test(slug)) return null
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'events',
    where: { slug: { equals: slug } },
    depth: 1,
    limit: 1,
    pagination: false,
    ...publicRead,
  })
  const doc = docs[0]
  if (!doc) return null

  const [taken, mine] = await Promise.all([
    takenByEvent([doc.id]),
    user
      ? payload.find({
          collection: 'event-registrations',
          where: { and: [{ event: { equals: doc.id } }, { user: { equals: user.id } }] },
          depth: 0,
          limit: 1,
          pagination: false,
          select: { event: true },
          overrideAccess: false,
          user,
        })
      : Promise.resolve({ docs: [] as { id: number }[] }),
  ])
  const view = toView(doc, taken.get(doc.id) ?? 0)
  const myId = mine.docs[0]?.id
  return {
    ...view,
    myRegistrationId: myId !== undefined ? String(myId) : undefined,
    block: registrationBlock({
      startsAt: doc.startsAt,
      price: view.price,
      capacity: view.capacity,
      taken: taken.get(doc.id) ?? 0,
      alreadyRegistered: myId !== undefined,
    }),
  }
}

/** Записи пользовательницы: ближайшие сверху, прошедшие — в конце. */
export async function listMyEventRegistrations(user: User): Promise<MyEventRegistrationView[]> {
  const payload = await getPayloadClient()
  const where: Where = { user: { equals: user.id } }
  const { docs } = await payload.find({
    collection: 'event-registrations',
    where,
    depth: 1,
    limit: 100,
    pagination: false,
    overrideAccess: false,
    user,
  })
  const now = Date.now()
  const views = docs
    .map((d): MyEventRegistrationView | null => {
      const e = typeof d.event === 'object' ? d.event : null
      if (!e) return null
      const isPast = new Date(e.startsAt).getTime() <= now
      return {
        id: String(d.id),
        eventTitle: e.title,
        eventSlug: e.slug ?? undefined,
        startsAt: toLocalDateTime(e.startsAt),
        place: e.place,
        isPast,
        // Платную запись (с платежом) отменяют через поддержку — возврат денег вручную.
        canCancel: !isPast && !d.payment,
      }
    })
    .filter((v): v is MyEventRegistrationView => v !== null)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  return [...views.filter((v) => !v.isPast), ...views.filter((v) => v.isPast).reverse()]
}

/** «Сегодня» по Челябинску — для группировки ленты. */
export const eventsToday = (): string => todayLocalDay()
