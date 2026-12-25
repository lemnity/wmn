import type { Where } from 'payload'

import type { ExcursionRequest, Maternity, User } from '@/payload-types'

import { toLocalDateTime } from './dates'
import { getPayloadClient, publicRead } from './payload'

/**
 * Запись на экскурсию и «Мои записи». Модуль только для сервера.
 * Заявки читаем от имени пользовательницы (overrideAccess: false + user) — сервер
 * сам ограничит выборку её заявками (access коллекции excursion-requests).
 */

export type ExcursionRequestStatus = ExcursionRequest['status']

export type BookingSlot = {
  id: string
  /** ISO c +05:00. */
  startsAt: string
  capacity: number
  seatsLeft: number
  note?: string
  /** У пользовательницы уже есть живая заявка на этот слот. */
  alreadyBooked: boolean
}

export type BookingData = {
  maternity: { id: string; slug: string; name: string }
  /** Будущие слоты со свободными местами (и те, на которые она уже записана — для подписи). */
  slots: BookingSlot[]
}

export type MyRequestView = {
  id: string
  status: ExcursionRequestStatus
  /** ISO c +05:00; undefined — у старой заявки нет даты слота. */
  slotAt?: string
  isPast: boolean
  maternityName: string
  maternitySlug?: string
  staffComment?: string
  /** Отменить можно только свою новую заявку на будущий слот. */
  canCancel: boolean
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Занятые места по слотам одним запросом. Наружу — только числа, без данных заявок. */
async function takenByExcursion(ids: number[]): Promise<Map<number, number>> {
  const map = new Map<number, number>()
  if (ids.length === 0) return map
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'excursion-requests',
    where: { and: [{ excursion: { in: ids } }, { status: { not_equals: 'rejected' } }] },
    depth: 0,
    limit: 5000,
    pagination: false,
    select: { excursion: true },
    // Гостю и пользовательнице чужие заявки не видны, а число занятых мест — публичная информация.
    overrideAccess: true,
  })
  for (const d of docs) {
    const id = typeof d.excursion === 'object' ? d.excursion.id : d.excursion
    map.set(id, (map.get(id) ?? 0) + 1)
  }
  return map
}

/** Данные формы записи. null — такого роддома нет. */
export async function getExcursionBooking(slug: string, user: User): Promise<BookingData | null> {
  if (!SLUG_RE.test(slug)) return null
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'maternities',
    where: { slug: { equals: slug } },
    depth: 0,
    limit: 1,
    pagination: false,
    select: { name: true, slug: true },
    ...publicRead,
  })
  const m = docs[0] as Pick<Maternity, 'id' | 'name' | 'slug'> | undefined
  if (!m) return null

  const { docs: excursions } = await payload.find({
    collection: 'excursions',
    where: {
      and: [
        { maternity: { equals: m.id } },
        { startsAt: { greater_than: new Date().toISOString() } },
      ],
    },
    sort: 'startsAt',
    depth: 0,
    limit: 20,
    pagination: false,
    ...publicRead,
  })

  const ids = excursions.map((e) => e.id)
  const [taken, mine] = await Promise.all([
    takenByExcursion(ids),
    ids.length
      ? payload.find({
          collection: 'excursion-requests',
          where: { and: [{ excursion: { in: ids } }, { status: { not_equals: 'rejected' } }] },
          depth: 0,
          limit: 100,
          pagination: false,
          select: { excursion: true },
          overrideAccess: false,
          user,
        })
      : Promise.resolve({ docs: [] as Pick<ExcursionRequest, 'excursion'>[] }),
  ])
  const bookedIds = new Set(
    mine.docs.map((d) => (typeof d.excursion === 'object' ? d.excursion.id : d.excursion)),
  )

  const slots: BookingSlot[] = excursions
    .map((e) => ({
      id: String(e.id),
      startsAt: toLocalDateTime(e.startsAt),
      capacity: e.capacity,
      seatsLeft: Math.max(0, e.capacity - (taken.get(e.id) ?? 0)),
      note: e.note ?? undefined,
      alreadyBooked: bookedIds.has(e.id),
    }))
    .filter((s) => s.seatsLeft > 0 || s.alreadyBooked)

  return { maternity: { id: String(m.id), slug: m.slug, name: m.name }, slots }
}

/** Заявки пользовательницы: ближайшие будущие сверху, прошедшие — в конце. */
export async function listMyExcursionRequests(user: User): Promise<MyRequestView[]> {
  const payload = await getPayloadClient()
  const where: Where = { user: { equals: user.id } }
  const { docs } = await payload.find({
    collection: 'excursion-requests',
    where,
    sort: 'slotAt',
    depth: 1,
    limit: 100,
    pagination: false,
    overrideAccess: false,
    user,
  })

  const now = Date.now()
  const views = docs.map((d): MyRequestView => {
    const maternity = typeof d.maternity === 'object' && d.maternity ? d.maternity : null
    const slotIso =
      d.slotAt ??
      (typeof d.excursion === 'object' && d.excursion ? d.excursion.startsAt : undefined)
    const isPast = slotIso ? new Date(slotIso).getTime() <= now : false
    return {
      id: String(d.id),
      status: d.status,
      slotAt: slotIso ? toLocalDateTime(slotIso) : undefined,
      isPast,
      maternityName: maternity?.name ?? 'Роддом',
      maternitySlug: maternity?.slug,
      staffComment: d.staffComment?.trim() || undefined,
      canCancel: d.status === 'new' && !isPast,
    }
  })

  return [...views.filter((v) => !v.isPast), ...views.filter((v) => v.isPast).reverse()]
}
