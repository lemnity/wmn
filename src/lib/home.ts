/**
 * Отбор данных для главной (docs/design/home.md): чистые функции без Payload и React (rules.md 3.2).
 */

/** Сколько роддомов показываем на гостевой главной (home.md 4.4). */
export const HOME_MATERNITIES_LIMIT = 3
/** «Рядом с вами»: окно и число событий (home.md 5, 9.2). */
export const NEARBY_EVENTS_DAYS = 14
export const NEARBY_EVENTS_LIMIT = 2

/** `YYYY-MM-DD` + n календарных дней. */
function plusDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

type NearbyEvent = {
  day: string
  audience: 'all' | 'pregnancy' | 'postpartum'
  maternity?: { slug: string }
}

/**
 * События «Рядом с вами»: на 14 дней вперёд, не больше двух, событие своего роддома — первым.
 * После родов — только с меткой «После родов»; в беременность метку «После родов» прячем.
 */
export function nearbyEvents<T extends NearbyEvent>(
  events: readonly T[],
  opts: {
    today: string
    phase: 'pregnancy' | 'postpartum'
    maternitySlug?: string
    limit?: number
  },
): T[] {
  const last = plusDays(opts.today, NEARBY_EVENTS_DAYS)
  const fits = events
    .filter((e) => e.day >= opts.today && e.day <= last)
    .filter((e) =>
      opts.phase === 'postpartum' ? e.audience === 'postpartum' : e.audience !== 'postpartum',
    )
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
  const own = opts.maternitySlug
    ? fits.find((e) => e.maternity?.slug === opts.maternitySlug)
    : undefined
  const ordered = own ? [own, ...fits.filter((e) => e !== own)] : fits
  return ordered.slice(0, opts.limit ?? NEARBY_EVENTS_LIMIT)
}

/** Роддома на главной: сначала принимающие по алфавиту, затем на мойке; не больше трёх. */
export function homeMaternities<T extends { name: string; washingNow?: unknown }>(
  list: readonly T[],
  limit: number = HOME_MATERNITIES_LIMIT,
): T[] {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, 'ru')
  const open = list.filter((m) => !m.washingNow).sort(byName)
  const washing = list.filter((m) => m.washingNow).sort(byName)
  return [...open, ...washing].slice(0, limit)
}

/** Строка ленты «Ближайшие дни» на мобильной «Сегодня»: событие афиши или своя запись. */
export type HomeDayItem = {
  key: string
  /** `YYYY-MM-DD`. */
  day: string
  /** ISO c +05:00 — для порядка и времени в подписи. */
  startsAt: string
  title: string
  href: string
  /** Своя запись (мероприятие, экскурсия, приём специалиста). */
  mine: boolean
  /** Цена события афиши; у своих записей нет. */
  price?: number
}

/** Сколько своих записей вплетаем в ленту — остальное в «Мои записи». */
export const HOME_RECORDS_LIMIT = 3

/**
 * Одна лента «Ближайшие дни»: события рядом и свои записи по времени. Если на событие уже есть
 * запись (та же ссылка), строка одна — с отметкой «вы записаны». Своих записей — не больше трёх.
 */
export function homeDays(
  events: readonly { id: string; slug: string; title: string; day: string; startsAt: string; price: number }[],
  records: readonly { kind: string; title: string; day: string; startsAt: string; href: string }[],
  limit: number = HOME_RECORDS_LIMIT,
): HomeDayItem[] {
  const mine = records.slice(0, limit)
  const mineHrefs = new Set(mine.filter((r) => r.kind === 'event').map((r) => r.href))
  const items: HomeDayItem[] = [
    ...events
      .filter((e) => !mineHrefs.has(`/sobytiya/${e.slug}`))
      .map((e) => ({
        key: `e-${e.id}`,
        day: e.day,
        startsAt: e.startsAt,
        title: e.title,
        href: `/sobytiya/${e.slug}`,
        mine: false,
        price: e.price,
      })),
    ...mine.map((r, i) => ({
      key: `r-${r.kind}-${i}-${r.startsAt}`,
      day: r.day,
      startsAt: r.startsAt,
      title: r.title,
      href: r.href,
      mine: true,
    })),
  ]
  return items.sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

type DayRangeLike = { startsAt: string; endsAt: string }

/**
 * Статус строки «Мой роддом» без противоречий с плашкой о санитарных днях: если санитарные дни
 * попадают на её дату, «сегодня принимает» пишем только вместе с ними.
 * `formatRange`/`formatDay` передаёт вызывающий (форматирование дат — в data/dates).
 */
export function maternityStatus(opts: {
  /** Санитарные дни идут сегодня. */
  washingToday: DayRangeLike | null
  /** Ближайшие санитарные дни, ещё не начались. */
  nextWashing: DayRangeLike | null
  /** Санитарные дни рядом с её ПДР (то же, что в плашке). */
  nearDue: readonly DayRangeLike[]
  /** Известно, принимает ли сегодня (есть дорожка таймлайна). */
  known: boolean
  formatRange: (start: string, end: string) => string
  formatDay: (day: string) => string
}): string {
  const { washingToday, nextWashing, nearDue, known, formatRange, formatDay } = opts
  if (washingToday) return `Сейчас санитарные дни, до ${formatDay(washingToday.endsAt)}`
  if (nearDue.length) {
    const ranges = nearDue.map((p) => formatRange(p.startsAt, p.endsAt)).join(', ')
    return `${known ? 'Сегодня принимает. ' : ''}Санитарные дни ${ranges}, рядом с вашей датой`
  }
  if (!known) return 'Мой роддом'
  return nextWashing
    ? `Сегодня принимает. Санитарные дни с ${formatDay(nextWashing.startsAt)}`
    : 'Сегодня принимает'
}
