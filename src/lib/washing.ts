import { utcDayNumber } from './pregnancy'

export type WashingPeriod = { maternityId: string; startsAt: Date; endsAt: Date }

export const DEFAULT_WASHING_WINDOW_DAYS = 14

function overlapsWindow(period: WashingPeriod, dueDate: Date, windowDays: number): boolean {
  const dueDay = utcDayNumber(dueDate)
  return (
    utcDayNumber(period.startsAt) <= dueDay + windowDays &&
    utcDayNumber(period.endsAt) >= dueDay - windowDays
  )
}

/** Периоды мойки роддома, пересекающиеся с окном [ПДР − windowDays, ПДР + windowDays] включительно. */
export function findWashingConflicts(
  dueDate: Date,
  periods: WashingPeriod[],
  maternityId: string,
  windowDays = DEFAULT_WASHING_WINDOW_DAYS,
): WashingPeriod[] {
  return periods.filter((p) => p.maternityId === maternityId && overlapsWindow(p, dueDate, windowDays))
}

export function maternitiesFreeInWindow(
  dueDate: Date,
  periods: WashingPeriod[],
  allMaternityIds: string[],
  windowDays = DEFAULT_WASHING_WINDOW_DAYS,
): string[] {
  const busy = new Set(
    periods.filter((p) => overlapsWindow(p, dueDate, windowDays)).map((p) => p.maternityId),
  )
  return allMaternityIds.filter((id) => !busy.has(id))
}

/** Сколько альтернатив показываем рядом с предупреждением: 2–3, чтобы не перегружать (screens.md 3.2). */
export const WASHING_ALTERNATIVES_LIMIT = 3

export type WashingWarningResult = {
  /** Мойки своего роддома в окне ПДР ±windowDays, ещё не закончившиеся, по дате начала. */
  conflicts: WashingPeriod[]
  /** Роддома без мойки во всём окне, кроме своего, в исходном порядке, не больше `limit`. */
  alternativeIds: string[]
}

/**
 * «Мой роддом закроется на санитарные дни» (PRD 5.1): есть ли у выбранного роддома мойка в окне ПДР ±2 недели
 * и какие роддома в это окно принимают. Мойка, которая уже закончилась (раньше `today`), не тревожит:
 * её не показываем. Нет актуальных пересечений — null, плашки нет.
 */
export function washingWarning(params: {
  dueDate: Date
  today: Date
  maternityId: string
  periods: WashingPeriod[]
  /** Все роддома в желаемом порядке показа (например, по названию). */
  allMaternityIds: string[]
  windowDays?: number
  limit?: number
}): WashingWarningResult | null {
  const {
    dueDate,
    today,
    maternityId,
    periods,
    allMaternityIds,
    windowDays = DEFAULT_WASHING_WINDOW_DAYS,
    limit = WASHING_ALTERNATIVES_LIMIT,
  } = params
  const todayDay = utcDayNumber(today)
  const conflicts = findWashingConflicts(dueDate, periods, maternityId, windowDays)
    .filter((p) => utcDayNumber(p.endsAt) >= todayDay)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
  if (!conflicts.length) return null

  const alternativeIds = maternitiesFreeInWindow(dueDate, periods, allMaternityIds, windowDays)
    .filter((id) => id !== maternityId)
    .slice(0, Math.max(0, limit))
  return { conflicts, alternativeIds }
}
