import { formatDayLong, weekdayShort } from '@/data/dates'
import { plural } from '@/data/labels'

/** Подписи мероприятий. Без серверных зависимостей. */

/** «14 января, 11:00». `startsAt` — ISO c +05:00 (src/data/events). */
export function eventWhen(startsAt: string): string {
  return `${formatDayLong(startsAt.slice(0, 10))}, ${startsAt.slice(11, 16)}`
}

/** «вт, 14 января, 11:00» — для карточки. */
export function eventWhenLong(startsAt: string): string {
  return `${weekdayShort(startsAt)}, ${eventWhen(startsAt)}`
}

export function eventPrice(price: number): string {
  return price > 0 ? `${price.toLocaleString('ru-RU')} ₽` : 'Бесплатно'
}

/** «Осталось 3 места» / «Мест нет»; без лимита — undefined. */
export function seatsText(seatsLeft: number | null): string | undefined {
  if (seatsLeft === null) return undefined
  if (seatsLeft <= 0) return 'Мест нет'
  return `Осталось ${seatsLeft} ${plural(seatsLeft, ['место', 'места', 'мест'])}`
}

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export function monthShort(day: string): string {
  return MONTHS_SHORT[Number(day.slice(5, 7)) - 1]
}
