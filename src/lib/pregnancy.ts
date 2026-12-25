export const DAY_MS = 24 * 60 * 60 * 1000
export const PREGNANCY_DAYS = 280
export const MAX_WEEK = 42

export type PregnancyProgress = {
  week: number
  day: number
  daysLeft: number
  isPastDue: boolean
}

/**
 * Номер календарного дня по UTC-дате (без времени суток).
 * Считаем по UTC-полуночи, чтобы время и сдвиги часовых поясов/DST не меняли счёт.
 */
export function utcDayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / DAY_MS)
}

export function getPregnancyProgress(dueDate: Date, today: Date): PregnancyProgress {
  const dueDay = utcDayNumber(dueDate)
  const todayDay = utcDayNumber(today)
  const elapsed = todayDay - (dueDay - PREGNANCY_DAYS)

  let week: number
  let day: number
  if (elapsed < 0) {
    week = 1
    day = 1
  } else if (elapsed >= MAX_WEEK * 7) {
    week = MAX_WEEK
    day = 7
  } else {
    week = Math.floor(elapsed / 7) + 1
    day = (elapsed % 7) + 1
  }

  return { week, day, daysLeft: dueDay - todayDay, isPastDue: todayDay > dueDay }
}

/** ПДР по известной сегодня неделе и дню. Возвращает UTC-полночь. */
export function dueDateFromWeek(week: number, day: number, today: Date): Date {
  if (!Number.isInteger(week) || week < 1 || week > MAX_WEEK) {
    throw new RangeError(`Неделя должна быть целым числом от 1 до ${MAX_WEEK}, получено: ${week}`)
  }
  if (!Number.isInteger(day) || day < 1 || day > 7) {
    throw new RangeError(`День недели должен быть целым числом от 1 до 7, получено: ${day}`)
  }
  const elapsed = (week - 1) * 7 + (day - 1)
  const dueDay = utcDayNumber(today) - elapsed + PREGNANCY_DAYS
  return new Date(dueDay * DAY_MS)
}

/** Часовой пояс Челябинской области (UTC+5). */
export const DEFAULT_TIME_ZONE = 'Asia/Yekaterinburg'

/**
 * «Сегодня» по местному времени пользовательницы как UTC-полночь этой даты.
 * Нужно передавать в getPregnancyProgress вместо new Date(): иначе с 00:00 до 05:00
 * по Челябинску неделя и задания дня считались бы по вчерашней дате.
 */
export function localToday(now: Date = new Date(), timeZone: string = DEFAULT_TIME_ZONE): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day')))
}

export const POSTPARTUM_WEEKS = 40

export type PostpartumProgress = {
  /** 1..40 */
  week: number
  /** 1..7 */
  day: number
  /** Прошло больше 40 недель после родов */
  isOver: boolean
}

/** Неделя и день после родов по календарным дням (день родов — неделя 1, день 1). */
export function getPostpartumProgress(birthDate: Date, today: Date): PostpartumProgress {
  const elapsed = Math.max(0, utcDayNumber(today) - utcDayNumber(birthDate))
  const total = POSTPARTUM_WEEKS * 7
  if (elapsed >= total) return { week: POSTPARTUM_WEEKS, day: 7, isOver: true }
  return { week: Math.floor(elapsed / 7) + 1, day: (elapsed % 7) + 1, isOver: false }
}
