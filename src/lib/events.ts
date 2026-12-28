/**
 * Мероприятия: чистая логика без Payload и React (rules.md 3.2).
 * Фильтры афиши, свободные места, можно ли записаться, группировка по датам, slug из названия.
 */

export const EVENT_TYPES = [
  { value: 'lecture', label: 'Лекция', plural: 'Лекции' },
  { value: 'course', label: 'Курс', plural: 'Курсы' },
  { value: 'masterclass', label: 'Мастер-класс', plural: 'Мастер-классы' },
  { value: 'webinar', label: 'Вебинар', plural: 'Вебинары' },
  { value: 'forum', label: 'Форум', plural: 'Форумы' },
  { value: 'tour', label: 'Беременный тур', plural: 'Туры' },
] as const

export type EventTypeValue = (typeof EVENT_TYPES)[number]['value']

/** Для кого мероприятие: этап «После родов» по умолчанию видит только `all` и `postpartum`. */
export type EventAudience = 'all' | 'pregnancy' | 'postpartum'

export function eventTypeLabel(value: string): string {
  return EVENT_TYPES.find((t) => t.value === value)?.label ?? 'Мероприятие'
}

export function isEventType(value: unknown): value is EventTypeValue {
  return typeof value === 'string' && EVENT_TYPES.some((t) => t.value === value)
}

// --- Фильтры афиши (состояние в URL) ---

export type EventPriceFilter = 'free' | 'paid'

export type EventFilters = {
  type?: EventTypeValue
  price?: EventPriceFilter
  /** Только со свободными местами. */
  seats?: boolean
  /** Только онлайн. */
  online?: boolean
}

type Params = Record<string, string | string[] | undefined>

const first = (v: string | string[] | undefined): string | undefined =>
  Array.isArray(v) ? v[0] : v

/** Разбор searchParams; всё неизвестное молча отбрасываем. */
export function parseEventParams(params: Params): EventFilters {
  const filters: EventFilters = {}
  const type = first(params.tip)
  if (isEventType(type)) filters.type = type
  const price = first(params.cena)
  if (price === 'free' || price === 'paid') filters.price = price
  if (first(params.mesta) === '1') filters.seats = true
  if (first(params.onlain) === '1') filters.online = true
  return filters
}

export function eventsHref(filters: EventFilters): string {
  const q = new URLSearchParams()
  if (filters.type) q.set('tip', filters.type)
  if (filters.price) q.set('cena', filters.price)
  if (filters.seats) q.set('mesta', '1')
  if (filters.online) q.set('onlain', '1')
  const s = q.toString()
  return s ? `/sobytiya?${s}` : '/sobytiya'
}

export function hasActiveEventFilters(filters: EventFilters): boolean {
  return Boolean(filters.type || filters.price || filters.seats || filters.online)
}

// --- Места и запись ---

/** Свободные места; null — без ограничения. Никогда не меньше нуля. */
export function seatsLeft(capacity: number | null | undefined, taken: number): number | null {
  if (!capacity || capacity <= 0) return null
  return Math.max(0, capacity - taken)
}

export type RegistrationCheck = {
  startsAt: string
  price: number
  capacity: number | null | undefined
  taken: number
  alreadyRegistered: boolean
}

/** Почему записаться нельзя; null — можно. Порядок важен: сначала то, что не изменится. */
export type RegistrationBlock = 'past' | 'already' | 'paid' | 'full'

/**
 * Можно ли записаться сейчас. Платные мероприятия пока без записи: оплата появится
 * в конце проекта (решение заказчика), до тех пор — только цена и спокойная плашка.
 */
export function registrationBlock(
  e: RegistrationCheck,
  now: Date = new Date(),
): RegistrationBlock | null {
  if (new Date(e.startsAt).getTime() <= now.getTime()) return 'past'
  if (e.alreadyRegistered) return 'already'
  if (e.price > 0) return 'paid'
  const left = seatsLeft(e.capacity, e.taken)
  if (left !== null && left <= 0) return 'full'
  return null
}

export type FilterableEvent = {
  type: string
  price: number
  isOnline: boolean
  seatsLeft: number | null
}

export function matchesEventFilters(e: FilterableEvent, f: EventFilters): boolean {
  if (f.type && e.type !== f.type) return false
  if (f.price === 'free' && e.price > 0) return false
  if (f.price === 'paid' && e.price <= 0) return false
  if (f.seats && e.seatsLeft !== null && e.seatsLeft <= 0) return false
  if (f.online && !e.isOnline) return false
  return true
}

/** Видно ли мероприятие на этапе: «после родов» не показывает события про подготовку к родам. */
export function visibleForStage(
  audience: EventAudience,
  stage: 'pregnant' | 'postpartum' | null,
): boolean {
  if (stage === 'postpartum') return audience !== 'pregnancy'
  if (stage === 'pregnant') return audience !== 'postpartum'
  return true
}

// --- Группировка по датам ---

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

/**
 * Группы ленты: «Эта неделя» (сегодня и следующие 6 дней), дальше — по месяцам
 * («Январь», а для другого года — «Январь 2028»). `day` и `today` — `YYYY-MM-DD` по Челябинску.
 * Порядок событий внутри сохраняется, порядок групп — по первому появлению.
 */
export function groupByPeriod<T extends { day: string }>(
  items: T[],
  today: string,
): { title: string; items: T[] }[] {
  const weekEnd = Date.parse(`${today}T00:00:00Z`) + 6 * 86_400_000
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const t = Date.parse(`${item.day}T00:00:00Z`)
    let title: string
    if (t <= weekEnd) {
      title = 'Эта неделя'
    } else {
      const [y, m] = item.day.split('-').map(Number)
      title = String(y) === today.slice(0, 4) ? MONTHS_NOM[m - 1] : `${MONTHS_NOM[m - 1]} ${y}`
    }
    const list = groups.get(title) ?? []
    list.push(item)
    groups.set(title, list)
  }
  return Array.from(groups, ([title, list]) => ({ title, items: list }))
}

// --- slug ---

const TRANSLIT: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'j',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'c',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** «Лекция „Как выбрать роддом“ (пример)» → `lekciya-kak-vybrat-roddom-primer`. Не длиннее 80 знаков. */
export function slugify(title: string): string {
  const latin = Array.from(title.toLowerCase())
    .map((ch) => TRANSLIT[ch] ?? ch)
    .join('')
  return latin
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}
