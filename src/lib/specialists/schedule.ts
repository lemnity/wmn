/**
 * Расписание онлайн-записи к специалисту: неделя с понедельника, дни и время по Челябинску
 * (Asia/Yekaterinburg, UTC+5 без перехода на летнее время). Чистые функции — годятся и для клиента.
 */

import {
  addDays,
  formatDayLong,
  formatDayRange,
  toLocalDateTime,
  toLocalDay,
  todayLocalDay,
  weekdayShort,
} from '@/data/dates'

import type { FormatValue } from './specializations'

/** Сколько недель вперёд можно листать (и на сколько вперёд сервер отдаёт окна). */
export const HORIZON_WEEKS = 4

export type SlotInput = {
  id: string
  /** ISO-время начала (UTC или со смещением). */
  startsAt: string
  format: FormatValue
  /** Окно занято чужой живой записью или закрыто редакцией. */
  taken: boolean
  /** Живая запись текущей пользовательницы на это окно. */
  mine?: boolean
}

/** free — можно выбрать; taken — занято; mine — уже ваша запись; past — время прошло. */
export type SlotState = 'free' | 'taken' | 'mine' | 'past'

export type DaySlot = {
  id: string
  /** `HH:mm` по Челябинску. */
  time: string
  format: FormatValue
  state: SlotState
}

export type ScheduleDay = {
  /** `YYYY-MM-DD` по Челябинску. */
  day: string
  /** «пн». */
  weekday: string
  dayOfMonth: number
  isToday: boolean
  isPast: boolean
  slots: DaySlot[]
  freeCount: number
  /** Есть хотя бы одно свободное будущее окно. */
  available: boolean
}

/** Понедельник недели, в которую попадает день `YYYY-MM-DD`. */
export function mondayOf(day: string): string {
  const dow = new Date(`${day.slice(0, 10)}T00:00:00Z`).getUTCDay() // 0 — воскресенье
  return addDays(day.slice(0, 10), -((dow + 6) % 7))
}

export function slotState(slot: SlotInput, now: Date): SlotState {
  if (slot.mine) return 'mine'
  if (new Date(slot.startsAt).getTime() <= now.getTime()) return 'past'
  return slot.taken ? 'taken' : 'free'
}

/** Семь дней недели с окнами; окна внутри дня — по времени. */
export function buildWeek(slots: SlotInput[], weekStart: string, now: Date): ScheduleDay[] {
  const today = todayLocalDay(now)
  const byDay = new Map<string, SlotInput[]>()
  for (const s of slots) {
    const day = toLocalDay(s.startsAt)
    const list = byDay.get(day) ?? []
    list.push(s)
    byDay.set(day, list)
  }
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(weekStart, i)
    const daySlots = (byDay.get(day) ?? [])
      .slice()
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
      .map((s): DaySlot => ({
        id: s.id,
        time: toLocalDateTime(s.startsAt).slice(11, 16),
        format: s.format,
        state: slotState(s, now),
      }))
    const freeCount = daySlots.filter((s) => s.state === 'free').length
    return {
      day,
      weekday: weekdayShort(day),
      dayOfMonth: Number(day.slice(8, 10)),
      isToday: day === today,
      isPast: day < today,
      slots: daySlots,
      freeCount,
      available: freeCount > 0,
    }
  })
}

/**
 * Границы листания: от текущей недели до недели последнего окна, но не дальше горизонта.
 * Возвращает понедельники.
 */
export function weekBounds(
  slots: SlotInput[],
  now: Date,
  horizonWeeks: number = HORIZON_WEEKS,
): { first: string; last: string } {
  const first = mondayOf(todayLocalDay(now))
  const horizon = addDays(first, 7 * (Math.max(1, horizonWeeks) - 1))
  let lastSlotDay = first
  for (const s of slots) {
    const d = toLocalDay(s.startsAt)
    if (d > lastSlotDay) lastSlotDay = d
  }
  const lastByData = mondayOf(lastSlotDay)
  return { first, last: lastByData < horizon ? lastByData : horizon }
}

/** Соседняя неделя или null, если за границей. */
export function shiftWeek(
  weekStart: string,
  dir: -1 | 1,
  bounds: { first: string; last: string },
): string | null {
  const next = addDays(weekStart, dir * 7)
  return next < bounds.first || next > bounds.last ? null : next
}

/** Первый день с свободным окном в пределах границ; если нет — сегодняшний день текущей недели. */
export function initialSelection(
  slots: SlotInput[],
  now: Date,
  horizonWeeks: number = HORIZON_WEEKS,
): { weekStart: string; day: string; hasAny: boolean } {
  const bounds = weekBounds(slots, now, horizonWeeks)
  for (let w = bounds.first; w <= bounds.last; w = addDays(w, 7)) {
    const found = buildWeek(slots, w, now).find((d) => d.available)
    if (found) return { weekStart: w, day: found.day, hasAny: true }
  }
  return { weekStart: bounds.first, day: todayLocalDay(now), hasAny: false }
}

/** «12–18 января» или «29 декабря – 4 января». */
export function formatWeekLabel(weekStart: string): string {
  return formatDayRange(weekStart, addDays(weekStart, 6))
}

/** Подпись дня для диктора: «15 января, свободно 3» / «15 января, свободного времени нет». */
export function dayAriaLabel(d: ScheduleDay, today: string): string {
  const base = `${d.isToday ? 'Сегодня, ' : ''}${formatDayLong(d.day, today)}`
  if (d.available) return `${base}, свободно ${d.freeCount}`
  return `${base}, свободного времени нет`
}
