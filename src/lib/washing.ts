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
