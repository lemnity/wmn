import type { SpecialistBooking, User } from '@/payload-types'
import { ACTIVE_BOOKING_STATUSES } from '@/hooks/specialistBookings'
import { HORIZON_WEEKS, mondayOf, type SlotInput } from '@/lib/specialists/schedule'
import { isFormat, type FormatValue } from '@/lib/specialists/specializations'

import { addDays, toLocalDateTime, todayLocalDay } from './dates'
import { getPayloadClient } from './payload'

/**
 * Онлайн-запись к специалисту и «Мои записи». Модуль только для сервера.
 * Занятость окна — публичная информация (только да/нет), поэтому записи для неё читаем
 * с overrideAccess и наружу отдаём только флаги, без данных записей.
 */

export type SpecialistBookingStatus = SpecialistBooking['status']

export type MySpecialistBookingView = {
  id: string
  status: SpecialistBookingStatus
  /** ISO c +05:00. */
  slotAt?: string
  isPast: boolean
  specialistName: string
  specialistSlug?: string
  format?: FormatValue
  /** Отменить можно свою живую запись на будущее время. */
  canCancel: boolean
}

const relIdNum = (v: unknown): number | null =>
  typeof v === 'number'
    ? v
    : v && typeof v === 'object' && 'id' in v
      ? Number((v as { id: unknown }).id)
      : null

/** Окна специалиста от начала сегодняшнего дня до горизонта записи, с занятостью. */
export async function getSpecialistSchedule(
  specialistId: string | number,
  user: User | null,
  now: Date = new Date(),
): Promise<SlotInput[]> {
  const payload = await getPayloadClient()
  const today = todayLocalDay(now)
  const from = `${today}T00:00:00+05:00`
  const to = `${addDays(mondayOf(today), 7 * HORIZON_WEEKS)}T00:00:00+05:00`

  const { docs: slots } = await payload.find({
    collection: 'specialist-slots',
    where: {
      and: [
        { specialist: { equals: Number(specialistId) } },
        { startsAt: { greater_than_equal: new Date(from).toISOString() } },
        { startsAt: { less_than: new Date(to).toISOString() } },
      ],
    },
    sort: 'startsAt',
    depth: 0,
    limit: 500,
    pagination: false,
    overrideAccess: true,
  })
  if (slots.length === 0) return []

  const { docs: bookings } = await payload.find({
    collection: 'specialist-bookings',
    where: {
      and: [
        { slot: { in: slots.map((s) => s.id) } },
        { status: { in: [...ACTIVE_BOOKING_STATUSES] } },
      ],
    },
    depth: 0,
    limit: 1000,
    pagination: false,
    select: { slot: true, user: true },
    overrideAccess: true,
  })
  const takenBy = new Map<number, number | null>()
  for (const b of bookings) {
    const slotId = relIdNum(b.slot)
    if (slotId !== null) takenBy.set(slotId, relIdNum(b.user))
  }

  return slots
    .filter((s) => isFormat(s.format))
    .map((s): SlotInput => {
      const hasBooking = takenBy.has(s.id)
      const mine = Boolean(user) && hasBooking && takenBy.get(s.id) === user?.id
      return {
        id: String(s.id),
        startsAt: toLocalDateTime(s.startsAt),
        format: s.format as FormatValue,
        taken: Boolean(s.blocked) || (hasBooking && !mine),
        mine,
      }
    })
}

/** Записи пользовательницы к специалистам: ближайшие сверху, прошедшие и отменённые — в конце. */
export async function listMySpecialistBookings(
  user: User,
  now: Date = new Date(),
): Promise<MySpecialistBookingView[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'specialist-bookings',
    where: { user: { equals: user.id } },
    sort: 'slotAt',
    depth: 1,
    limit: 100,
    pagination: false,
    overrideAccess: false,
    user,
  })

  const views = docs.map((d): MySpecialistBookingView => {
    const specialist = typeof d.specialist === 'object' && d.specialist ? d.specialist : null
    const isPast = d.slotAt ? new Date(d.slotAt).getTime() <= now.getTime() : false
    const live = d.status === 'new' || d.status === 'confirmed'
    return {
      id: String(d.id),
      status: d.status,
      slotAt: d.slotAt ? toLocalDateTime(d.slotAt) : undefined,
      isPast,
      specialistName: specialist?.name ?? 'Специалист',
      specialistSlug: specialist?.slug,
      format: isFormat(d.format) ? d.format : undefined,
      canCancel: live && !isPast,
    }
  })

  const upcoming = views.filter(
    (v) => !v.isPast && (v.status === 'new' || v.status === 'confirmed'),
  )
  const rest = views.filter((v) => !upcoming.includes(v)).reverse()
  return [...upcoming, ...rest]
}
