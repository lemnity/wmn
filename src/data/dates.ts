/**
 * Перевод дат из БД (UTC) в местное время Челябинска для интерфейса.
 * Без серверных зависимостей — можно использовать и на клиенте.
 */

import { DEFAULT_TIME_ZONE, localToday } from '@/lib/pregnancy'

const partsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: DEFAULT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function localParts(date: Date) {
  const parts = partsFormatter.formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return { y: get('year'), m: get('month'), d: get('day'), hh: get('hour'), mm: get('minute') }
}

/** Календарный день по Челябинску: `YYYY-MM-DD`. */
export function toLocalDay(iso: string | Date): string {
  const { y, m, d } = localParts(typeof iso === 'string' ? new Date(iso) : iso)
  return `${y}-${m}-${d}`
}

/**
 * Дата и время по Челябинску строкой `YYYY-MM-DDTHH:mm:00+05:00`.
 * Asia/Yekaterinburg живёт в UTC+5 без летнего времени, поэтому смещение постоянное.
 */
export function toLocalDateTime(iso: string | Date): string {
  const { y, m, d, hh, mm } = localParts(typeof iso === 'string' ? new Date(iso) : iso)
  return `${y}-${m}-${d}T${hh}:${mm}:00+05:00`
}

/** «Сегодня» по Челябинску: `YYYY-MM-DD` (rules.md 3.4 — только через localToday). */
export function todayLocalDay(now: Date = new Date()): string {
  return localToday(now).toISOString().slice(0, 10)
}

/** Сдвиг дня `YYYY-MM-DD` на n календарных дней. */
export function addDays(day: string, n: number): string {
  const t = Date.parse(`${day}T00:00:00Z`) + n * 86_400_000
  return new Date(t).toISOString().slice(0, 10)
}

/** Сколько календарных дней между двумя днями `YYYY-MM-DD` (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
}

const MONTHS_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]
const MONTHS_NOM = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

/** «14 января» или «14 января 2027», если год не текущий. */
export function formatDayLong(day: string, today: string = todayLocalDay()): string {
  const [y, m, d] = day.slice(0, 10).split('-').map(Number)
  const base = `${d} ${MONTHS_GEN[m - 1]}`
  return String(y) === today.slice(0, 4) ? base : `${base} ${y}`
}

/** «3–17 марта» или «22 декабря – 5 января» для дней `YYYY-MM-DD`. */
export function formatDayRange(start: string, end: string): string {
  const [ay, am, ad] = start.slice(0, 10).split('-').map(Number)
  const [by, bm, bd] = end.slice(0, 10).split('-').map(Number)
  if (am === bm && ay === by) return `${ad}–${bd} ${MONTHS_GEN[bm - 1]}`
  return `${ad} ${MONTHS_GEN[am - 1]} – ${bd} ${MONTHS_GEN[bm - 1]}`
}

/** «12.12.2026» — для подписей «Проверено врачом». */
export function formatDayNumeric(day: string): string {
  const [y, m, d] = day.slice(0, 10).split('-')
  return `${d}.${m}.${y}`
}

/** «Январь 2027» для выбора месяца. */
export function formatMonth(year: number, monthIndex: number): string {
  return `${MONTHS_NOM[monthIndex]} ${year}`
}

/** «вт» — день недели по-русски. */
export function weekdayShort(day: string): string {
  const names = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
  return names[new Date(`${day.slice(0, 10)}T00:00:00Z`).getUTCDay()]
}
