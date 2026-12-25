/**
 * Типизированные моковые данные для вёрстки.
 * Заменяются данными из Payload (src/payload-types.ts) — поля названы так же, как в docs/architecture.md, раздел 4.
 * Даты — ISO-строки, «сегодня» в моках = 2026-12-26.
 */

export type SessionStatus = 'guest' | 'member' | 'quiet'

/** Этап: «Жду малыша» (40 недель беременности) или «Уже родила» (40 недель после родов). */
export type Stage = 'pregnancy' | 'postpartum'

export type Session = {
  status: SessionStatus
  /** Для гостя не задан. */
  stage?: Stage
  name?: string
  /** ПДР, ISO — для этапа pregnancy. */
  dueDate?: string
  /** Дата родов, ISO — для этапа postpartum. */
  birthDate?: string
  /** Неделя текущего этапа: 1–42 беременности или 1–40 после родов. */
  week?: number
  day?: number
  hasAccess?: boolean
}

/** Вариант каркаса (навигация, шапка). Тихий режим важнее этапа. */
export type ShellVariant = 'guest' | 'pregnancy' | 'postpartum' | 'quiet'

export function shellVariant(session: Session): ShellVariant {
  if (session.status === 'guest') return 'guest'
  if (session.status === 'quiet') return 'quiet'
  return session.stage === 'postpartum' ? 'postpartum' : 'pregnancy'
}

export type WashingPeriod = { startsAt: string; endsAt: string }

export type Maternity = {
  id: string
  slug: string
  name: string
  shortName: string
  address: string
  district: string
  city: string
  phones: { label: string; value: string }[]
  services: string[]
  hasVideo: boolean
  washingPeriods: WashingPeriod[]
  contentUpdatedAt: string
  nextExcursionAt?: string
}

export type EventKind = 'lecture' | 'course' | 'excursion' | 'forum' | 'workshop'

export type EventItem = {
  id: string
  title: string
  kind: EventKind
  startsAt: string
  place: string
  /** Цена в рублях; 0 — бесплатно. */
  price: number
  seatsLeft?: number
}

export type ListingType = 'give' | 'need' | 'swap' | 'sell'

export type Listing = {
  id: string
  type: ListingType
  title: string
  price?: number
  district: string
  publishedAt: string
}

export type RedFlag = { id: string; title: string; body: string }
export type SupportTopic = 'crisis' | 'psychologist' | 'breastfeeding' | 'sleep' | 'payments' | 'nko'
export type SupportContact = {
  id: string
  title: string
  description: string
  phone?: string
  url?: string
  topic?: SupportTopic
  /** Для какого этапа показывать; без поля — для всех. */
  stages?: Stage[]
}
export type BagItem = { id: string; group: 'documents' | 'for-me' | 'for-baby' | 'partner'; text: string }

/** Сессия для каркаса. Пока нет авторизации — всегда гость. */
export const mockSession: Session = { status: 'guest' }

export const mockMemberSession: Session = {
  status: 'member',
  name: 'Анна',
  dueDate: '2027-04-10',
  stage: 'pregnancy',
  week: 25,
  day: 3,
  hasAccess: false,
}

/** Пользовательница на послеродовом этапе: 12-я неделя после родов. */
export const mockPostpartumSession: Session = {
  status: 'member',
  stage: 'postpartum',
  name: 'Мария',
  birthDate: '2026-10-03',
  week: 12,
  day: 5,
  hasAccess: true,
}

/** Срок прошёл ПДР — на «Сегодня» показываем бережный вопрос «Малыш уже родился?». */
export const mockPastDueSession: Session = {
  status: 'member',
  stage: 'pregnancy',
  name: 'Ольга',
  dueDate: '2026-12-20',
  week: 41,
  day: 0,
}

export const mockMaternities: Maternity[] = [
  {
    id: 'm1',
    slug: 'oblastnoj-perinatalnyj-centr',
    name: 'Областной перинатальный центр',
    shortName: 'Перинатальный центр',
    address: 'ул. Воровского, 70',
    district: 'Советский район',
    city: 'Челябинск',
    phones: [{ label: 'Приёмное', value: '+7 351 000-00-01' }],
    services: ['Партнёрские роды', 'Совместное пребывание', 'Платные палаты'],
    hasVideo: true,
    washingPeriods: [{ startsAt: '2027-03-03', endsAt: '2027-03-17' }],
    contentUpdatedAt: '2026-12-20',
    nextExcursionAt: '2027-01-14T11:00:00+05:00',
  },
  {
    id: 'm2',
    slug: 'roddom-gkb-8',
    name: 'Родильный дом ГКБ № 8',
    shortName: 'Роддом ГКБ № 8',
    address: 'ул. Горького, 28',
    district: 'Тракторозаводский район',
    city: 'Челябинск',
    phones: [{ label: 'Справочная', value: '+7 351 000-00-02' }],
    services: ['Партнёрские роды', 'Совместное пребывание'],
    hasVideo: false,
    washingPeriods: [{ startsAt: '2026-12-22', endsAt: '2027-01-05' }],
    contentUpdatedAt: '2026-12-24',
  },
  {
    id: 'm3',
    slug: 'roddom-gkb-6',
    name: 'Родильный дом ГКБ № 6',
    shortName: 'Роддом ГКБ № 6',
    address: 'ул. Румянцева, 28',
    district: 'Курчатовский район',
    city: 'Челябинск',
    phones: [{ label: 'Приёмное', value: '+7 351 000-00-03' }],
    services: ['Совместное пребывание', 'Платные палаты'],
    hasVideo: true,
    washingPeriods: [],
    contentUpdatedAt: '2026-11-30',
    nextExcursionAt: '2027-01-21T15:00:00+05:00',
  },
]

export const mockEvents: EventItem[] = [
  {
    id: 'e1',
    title: 'Экскурсия по перинатальному центру',
    kind: 'excursion',
    startsAt: '2027-01-14T11:00:00+05:00',
    place: 'ул. Воровского, 70',
    price: 0,
    seatsLeft: 6,
  },
  {
    id: 'e2',
    title: 'Лекция: как проходит первый день после выписки',
    kind: 'lecture',
    startsAt: '2027-01-16T12:00:00+05:00',
    place: 'Женская консультация № 3',
    price: 0,
  },
  {
    id: 'e3',
    title: 'Курс «Дыхание и движение»',
    kind: 'course',
    startsAt: '2027-01-19T18:30:00+05:00',
    place: 'Онлайн',
    price: 1500,
    seatsLeft: 12,
  },
]

export const mockListings: Listing[] = [
  { id: 'l1', type: 'give', title: 'Кроватка-люлька, самовывоз', district: 'Калининский район', publishedAt: '2026-12-25' },
  { id: 'l2', type: 'sell', title: 'Слинг-шарф, серый', price: 900, district: 'Центральный район', publishedAt: '2026-12-24' },
  { id: 'l3', type: 'need', title: 'Ищу автокресло 0+', district: 'Ленинский район', publishedAt: '2026-12-23' },
]

export const listingTypeLabels: Record<ListingType, string> = {
  give: 'Отдам',
  need: 'Нужно',
  swap: 'Обмен',
  sell: 'Продам',
}

/** Тексты-заглушки. Реальные формулировки утверждает акушер-гинеколог. */
export const mockRedFlags: RedFlag[] = [
  {
    id: 'rf1',
    title: 'Кровянистые выделения',
    body: 'Любое количество крови из половых путей. Если это про вас, звоните 103 сейчас. Ждать приёма не нужно.',
  },
  {
    id: 'rf2',
    title: 'Подтекают или отошли воды',
    body: 'Прозрачная или зеленоватая жидкость, даже немного. Запомните время и звоните 103.',
  },
  {
    id: 'rf3',
    title: 'Сильная головная боль, мушки перед глазами',
    body: 'Особенно если появились отёки лица и рук. Звоните 103, измерьте давление, если есть тонометр.',
  },
]

/** «Красные флаги» после родов. Тексты-заглушки, утверждает врач. */
export const mockPostpartumRedFlags: RedFlag[] = [
  {
    id: 'prf1',
    title: 'Сильное кровотечение',
    body: 'Прокладки хватает меньше чем на час или выходят крупные сгустки. Звоните 103 сейчас.',
  },
  {
    id: 'prf2',
    title: 'Температура 38 °C и выше',
    body: 'Особенно с болью в груди, внизу живота или в области шва. Звоните 103 или в свой роддом.',
  },
  {
    id: 'prf3',
    title: 'Сильная боль, которая не проходит',
    body: 'Боль в животе, груди, ноге или в области шва, которая усиливается. Звоните 103.',
  },
  {
    id: 'prf4',
    title: 'Мысли причинить вред себе или ребёнку',
    body: 'Это состояние лечится, и вы не виноваты. Позвоните 103 или на телефон доверия — вам помогут сейчас.',
  },
]

/** Чат кормящих мам — внешний, переход по ссылке. */
export const mockBreastfeedingChat = {
  title: 'Чат поддержки по грудному вскармливанию',
  description: 'Консультанты отвечают с 9:00 до 21:00',
  url: 'https://vk.com/',
}

export const mockSupportContacts: SupportContact[] = [
  {
    id: 's1',
    title: 'Телефон доверия для женщин',
    description: 'Круглосуточно, бесплатно, анонимно',
    phone: '8 800 000-00-00',
  },
  {
    id: 's2',
    title: 'Перинатальный психолог',
    description: 'Бесплатная консультация при областном центре, по записи',
    phone: '+7 351 000-00-10',
    topic: 'psychologist',
  },
  {
    id: 's3',
    title: 'Консультант по грудному вскармливанию',
    description: 'Выезд на дом и онлайн, есть бесплатные часы от НКО',
    phone: '+7 351 000-00-11',
    topic: 'breastfeeding',
    stages: ['postpartum'],
  },
  {
    id: 's4',
    title: 'Выплаты и пособия',
    description: 'Что положено после рождения ребёнка и куда подать заявление',
    url: 'https://www.gosuslugi.ru/',
    topic: 'payments',
    stages: ['postpartum'],
  },
]

export const mockBagItems: BagItem[] = [
  { id: 'b1', group: 'documents', text: 'Паспорт и полис ОМС' },
  { id: 'b2', group: 'documents', text: 'Обменная карта' },
  { id: 'b3', group: 'for-me', text: 'Тапочки, которые можно мыть' },
  { id: 'b4', group: 'for-baby', text: 'Подгузники для новорождённых' },
]

export const mockPostpartumDailyTip = {
  text: 'Сон урывками — нормально для первых месяцев. Если кто-то может побыть с ребёнком, попробуйте поспать днём хотя бы час.',
  source: 'Проверено врачом 12.12.2026',
}

export const mockDailyTip = {
  text: 'Если на приёме что-то осталось непонятным, запишите вопрос в дневник с отметкой «спросить врача» — список соберётся к следующему визиту.',
  source: 'Проверено врачом 12.12.2026',
}

/* ---------- форматтеры для моков (в продакшене — общий модуль) ---------- */

const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

function parts(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return { y, m, d }
}

/** «3–17 марта» или «22 декабря – 5 января». */
export function formatRange(startIso: string, endIso: string): string {
  const a = parts(startIso)
  const b = parts(endIso)
  if (a.m === b.m && a.y === b.y) return `${a.d}–${b.d} ${MONTHS_GEN[b.m - 1]}`
  return `${a.d} ${MONTHS_GEN[a.m - 1]} – ${b.d} ${MONTHS_GEN[b.m - 1]}`
}

/** «14 января». */
export function formatDay(iso: string): string {
  const { m, d } = parts(iso)
  return `${d} ${MONTHS_GEN[m - 1]}`
}

/** «14 января, 11:00» — время берём из строки как есть, без перевода часовых поясов. */
export function formatDateTime(iso: string): string {
  const time = iso.slice(11, 16)
  return time ? `${formatDay(iso)}, ${time}` : formatDay(iso)
}

/** Активная или ближайшая мойка, если она пересекает [today, today + daysAhead]. */
export function currentWashing(m: Maternity, todayIso = '2026-12-26', daysAhead = 60): WashingPeriod | undefined {
  const today = todayIso.slice(0, 10)
  const horizon = new Date(new Date(today).getTime() + daysAhead * 86_400_000).toISOString().slice(0, 10)
  return m.washingPeriods.find((p) => p.endsAt >= today && p.startsAt <= horizon)
}

export function isWashingNow(p: WashingPeriod, todayIso = '2026-12-26'): boolean {
  const today = todayIso.slice(0, 10)
  return p.startsAt <= today && today <= p.endsAt
}
