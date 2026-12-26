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
