import type { User } from '@/payload-types'
import {
  ACTIVITY_DAYS,
  buildActivity,
  buildWashTimeline,
  buildWeekStrip,
  dueCountdown,
  shiftDay,
  type Activity,
  type DueCountdown,
  type TimelineLaneInput,
  type WashTimeline,
  type WeekStripDay,
} from '@/lib/homeCharts'

import { todayLocalDay } from './dates'
import type { EventView } from './events'
import { listMyEventRegistrations } from './events'
import { listMyExcursionRequests } from './excursions'
import { listPublishedListings } from './listings'
import { listMaternities } from './maternities'
import { getPayloadClient } from './payload'
import type { SessionUser } from './session'
import { listSpecialists } from './specialists'
import type { TodayView } from './today'
import type { MaternityView } from './types'

/** Всё для графиков главной вошедшей (TodayBento и TodayScreen). */
export type HomeExtras = {
  /** `YYYY-MM-DD` по Челябинску. */
  today: string
  activity: Activity
  /** Таймлайн моек — только беременность; после родов null. */
  timeline: WashTimeline | null
  ownMaternityId: string | null
  week: WeekStripDay[]
  /** ПДР и путь до неё — только беременность с датой и согласием. */
  due: { day: string; countdown: DueCountdown } | null
  nextRecord: NextRecord | null
}

/** Пустые графики без БД: превью в /kit и запасной вариант, если данных нет. */
export function emptyHomeExtras(today: string): HomeExtras {
  return {
    today,
    activity: buildActivity({ today, taskDays: [], diaryDays: [] }),
    timeline: null,
    ownMaternityId: null,
    week: buildWeekStrip({ today, eventDays: [] }),
    due: null,
    nextRecord: null,
  }
}

/**
 * Данные графиков главной. Тихий режим сюда не доходит (у него свой экран без сроков).
 * ПДР берём как UTC-день даты — так же, как считает неделю getPregnancyProgress.
 */
export async function getHomeExtras(
  session: SessionUser,
  user: User,
  view: TodayView,
  upcoming: readonly EventView[],
  now: Date = new Date(),
): Promise<HomeExtras> {
  const today = todayLocalDay(now)
  const pregnancy = view.phase === 'pregnancy'
  const [activityInput, nextRecord, maternities] = await Promise.all([
    getActivityInput(user, now),
    getNextRecord(user),
    pregnancy ? listMaternities({}) : Promise.resolve([] as MaternityView[]),
  ])
  const dueDay =
    pregnancy && view.hasDate && !view.needsHealthConsent && session.dueDate
      ? new Date(session.dueDate).toISOString().slice(0, 10)
      : null
  const ownId = session.preferredMaternityId ? String(session.preferredMaternityId) : null
  const own = ownId ? maternities.find((m) => m.id === ownId) : undefined
  // Своё мероприятие уже есть в общем списке — добавляем только экскурсию, без двойной точки.
  const eventDays = [
    ...upcoming.map((e) => e.day),
    ...(nextRecord?.kind === 'excursion' ? [nextRecord.day] : []),
  ]

  return {
    today,
    activity: buildActivity({ today, ...activityInput }),
    timeline: pregnancy
      ? buildWashTimeline({ today, lanes: timelineLanes(maternities), dueDate: dueDay })
      : null,
    ownMaternityId: own ? ownId : null,
    week: buildWeekStrip({
      today,
      eventDays,
      washing: pregnancy ? (own?.washingPeriods ?? []) : [],
      dueDate: dueDay,
    }),
    due: dueDay ? { day: dueDay, countdown: dueCountdown(today, dueDay) } : null,
    nextRecord,
  }
}

/**
 * Цифры для графиков главной (home.md, раздел 10). Модуль только для сервера.
 * Личное (отметки дел, дневник, записи) читается от имени пользовательницы: overrideAccess: false + user.
 * Тексты дневника не читаем — только даты (select), поэтому и расшифровка не нужна.
 */

/** Дорожки таймлайна моек из каталога роддомов: порядок — по названию. */
export function timelineLanes(maternities: readonly MaternityView[]): TimelineLaneInput[] {
  return [...maternities]
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
    .map((m) => ({ id: m.id, name: m.name, slug: m.slug, periods: m.washingPeriods }))
}

export type ActivityInput = {
  /** День отметки — по одной строке на каждое отмеченное дело. */
  taskDays: string[]
  /** День записи дневника — по одной строке на запись. */
  diaryDays: string[]
}

/** Отметки дел и записи дневника за последние 14 дней. */
export async function getActivityInput(user: User, now: Date = new Date()): Promise<ActivityInput> {
  const payload = await getPayloadClient()
  const today = todayLocalDay(now)
  const since = `${shiftDay(today, -(ACTIVITY_DAYS - 1))}T00:00:00.000Z`
  const own = { overrideAccess: false, user } as const
  const [tasks, diary] = await Promise.all([
    payload.find({
      collection: 'task-completions',
      where: { and: [{ user: { equals: user.id } }, { date: { greater_than_equal: since } }] },
      depth: 0,
      limit: 500,
      pagination: false,
      select: { date: true },
      ...own,
    }),
    payload.find({
      collection: 'diary-entries',
      where: { and: [{ user: { equals: user.id } }, { date: { greater_than_equal: since } }] },
      depth: 0,
      limit: 500,
      pagination: false,
      select: { date: true },
      ...own,
    }),
  ])
  // Даты отметок и записей хранятся как местная полночь в UTC — день берём как есть.
  const day = (iso: string) => iso.slice(0, 10)
  return {
    taskDays: tasks.docs.map((d) => day(d.date)),
    diaryDays: diary.docs.map((d) => day(d.date)),
  }
}

export type NextRecord = {
  kind: 'event' | 'excursion'
  title: string
  /** ISO c +05:00. */
  startsAt: string
  /** `YYYY-MM-DD` по Челябинску. */
  day: string
  href: string
}

/** Ближайшая своя запись: мероприятие или экскурсия (не отклонённая). Нет — null. */
export async function getNextRecord(user: User): Promise<NextRecord | null> {
  const [events, excursions] = await Promise.all([
    listMyEventRegistrations(user).catch(() => []),
    listMyExcursionRequests(user).catch(() => []),
  ])
  const list: NextRecord[] = [
    ...events
      .filter((e) => !e.isPast)
      .map((e) => ({
        kind: 'event' as const,
        title: e.eventTitle,
        startsAt: e.startsAt,
        day: e.startsAt.slice(0, 10),
        href: e.eventSlug ? `/sobytiya/${e.eventSlug}` : '/kabinet/zapisi',
      })),
    ...excursions
      .filter((x) => !x.isPast && x.slotAt && x.status !== 'rejected')
      .map((x) => ({
        kind: 'excursion' as const,
        title: `Экскурсия: ${x.maternityName}`,
        startsAt: x.slotAt as string,
        day: (x.slotAt as string).slice(0, 10),
        href: '/kabinet/zapisi',
      })),
  ]
  list.sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  return list[0] ?? null
}

export type GuestCounts = {
  listings: number
  specialists: number
}

/** Сколько опубликованных объявлений и специалистов — для строки фактов на гостевой главной. */
export async function getGuestCounts(): Promise<GuestCounts> {
  const [listings, specialists] = await Promise.all([
    listPublishedListings().catch(() => []),
    listSpecialists().catch(() => []),
  ])
  return { listings: listings.length, specialists: specialists.length }
}

/** `YYYY-MM-DD` правки данных роддомов — для «обновлено N дней назад». */
export function maternityUpdateDays(maternities: readonly MaternityView[]): string[] {
  return maternities.map((m) => m.contentUpdatedAt.slice(0, 10))
}
