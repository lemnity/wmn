import { DISTRICTS } from '@/data/labels'
import type { DistrictValue } from '@/data/types'
import { normalizePhone } from '@/lib/phone'
import { normalizeVk } from '@/lib/specialists/contacts'

/**
 * Доска объявлений (screens.md 3.14): справочники, фильтры в URL, сортировка, «N дней назад»,
 * проверка формы. Чистый модуль без Payload и React — его импортируют и сервер, и клиент, и тесты.
 */

export const LISTING_TTL_DAYS = 30
export const MAX_ACTIVE_SELL_LISTINGS = 10
export const MAX_LISTING_PHOTOS = 5
/** Лимит одного фото до обработки (после sharp — webp до 2000px, обычно 200–600 КБ). */
export const MAX_LISTING_PHOTO_BYTES = 10 * 1024 * 1024
export const LISTING_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export type ListingType = 'give' | 'need' | 'swap' | 'sell'
export type ListingCategory =
  | 'baby_clothes'
  | 'maternity_clothes'
  | 'strollers'
  | 'furniture'
  | 'toys'
  | 'feeding'
  | 'hygiene'
  | 'books'
  | 'other'
export type ListingStatus = 'pending' | 'published' | 'rejected' | 'expired' | 'closed'
export type ListingContactKind = 'phone' | 'vk'

/** Порядок чипов из спецификации: Отдам, Нужно, Обмен, Продам. */
export const LISTING_TYPES: { value: ListingType; label: string }[] = [
  { value: 'give', label: 'Отдам' },
  { value: 'need', label: 'Нужно' },
  { value: 'swap', label: 'Обмен' },
  { value: 'sell', label: 'Продам' },
]

export const LISTING_CATEGORIES: { value: ListingCategory; label: string; short: string }[] = [
  { value: 'baby_clothes', label: 'Одежда для малыша', short: 'Одежда для малыша' },
  { value: 'maternity_clothes', label: 'Одежда для беременных', short: 'Для беременных' },
  { value: 'strollers', label: 'Коляски и автокресла', short: 'Коляски и автокресла' },
  { value: 'furniture', label: 'Мебель и кроватки', short: 'Мебель' },
  { value: 'toys', label: 'Игрушки и развитие', short: 'Игрушки' },
  { value: 'feeding', label: 'Кормление (кроме молока и вскрытых смесей)', short: 'Кормление' },
  { value: 'hygiene', label: 'Гигиена и уход (закрытые упаковки)', short: 'Гигиена и уход' },
  { value: 'books', label: 'Книги', short: 'Книги' },
  { value: 'other', label: 'Другое', short: 'Другое' },
]

/** Подписи статусов для автора («Мои объявления»). */
export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  pending: 'На проверке',
  published: 'Опубликовано',
  rejected: 'Отклонено',
  expired: 'Снято по сроку',
  closed: 'Снято',
}

export const LISTING_REPORT_REASONS = [
  { value: 'forbidden_item', label: 'Запрещённый товар' },
  { value: 'fraud', label: 'Похоже на мошенничество' },
  { value: 'spam', label: 'Спам или реклама' },
  { value: 'offensive', label: 'Оскорбления' },
  { value: 'other', label: 'Другое' },
] as const
export type ListingReportReason = (typeof LISTING_REPORT_REASONS)[number]['value']

export const isListingType = (v: unknown): v is ListingType =>
  typeof v === 'string' && LISTING_TYPES.some((t) => t.value === v)
export const isListingCategory = (v: unknown): v is ListingCategory =>
  typeof v === 'string' && LISTING_CATEGORIES.some((c) => c.value === v)
export const isReportReason = (v: unknown): v is ListingReportReason =>
  typeof v === 'string' && LISTING_REPORT_REASONS.some((r) => r.value === v)
const isDistrict = (v: unknown): v is DistrictValue =>
  typeof v === 'string' && DISTRICTS.some((d) => d.value === v)

export const listingTypeLabel = (t: ListingType) =>
  LISTING_TYPES.find((x) => x.value === t)?.label ?? t
export const listingCategoryLabel = (c: ListingCategory) =>
  LISTING_CATEGORIES.find((x) => x.value === c)?.short ?? c

/** Строка цены: только «Продам» — сумма, «Отдам» — «Бесплатно», остальным цены нет. */
export function listingPrice(type: ListingType, price: number | null | undefined): string | null {
  if (type === 'give') return 'Бесплатно'
  if (type !== 'sell' || price == null) return null
  if (price === 0) return 'Бесплатно'
  return `${new Intl.NumberFormat('ru-RU').format(price)} ₽`
}

// --- Фильтры в URL: /obyavleniya?tip=give&district=leninsky&cat=strollers ---

export type ListingFilters = {
  type?: ListingType
  district?: DistrictValue
  category?: ListingCategory
}

type SearchParams = Record<string, string | string[] | undefined>
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Неизвестные значения молча отбрасываем — URL правят руками. */
export function parseListingParams(sp: SearchParams): ListingFilters {
  const out: ListingFilters = {}
  const type = first(sp.tip)
  if (isListingType(type)) out.type = type
  const district = first(sp.district)
  if (isDistrict(district)) out.district = district
  const category = first(sp.cat)
  if (isListingCategory(category)) out.category = category
  return out
}

export function listingsHref(f: ListingFilters): string {
  const p = new URLSearchParams()
  if (f.type) p.set('tip', f.type)
  if (f.district) p.set('district', f.district)
  if (f.category) p.set('cat', f.category)
  const qs = p.toString()
  return qs ? `/obyavleniya?${qs}` : '/obyavleniya'
}

export const hasActiveListingFilters = (f: ListingFilters) =>
  Boolean(f.type || f.district || f.category)

type Condition = Record<string, { equals: string }>

/** Условие where для Payload (простой объект, без импорта Payload). */
export function listingFilterWhere(f: ListingFilters): Condition[] {
  const and: Condition[] = []
  if (f.type) and.push({ type: { equals: f.type } })
  if (f.district) and.push({ district: { equals: f.district } })
  if (f.category) and.push({ category: { equals: f.category } })
  return and
}

// --- Сортировка и даты ---

/**
 * Порядок ленты: бесплатные («Отдам» и «Продам» за 0 ₽) первыми, внутри групп — свежие сверху.
 * Не мутирует входной массив.
 */
export function sortListings<
  T extends { type: ListingType; price?: number | null; createdAt: string },
>(items: readonly T[]): T[] {
  const free = (x: T) => x.type === 'give' || (x.type === 'sell' && x.price === 0)
  return [...items].sort((a, b) => {
    const fa = free(a) ? 0 : 1
    const fb = free(b) ? 0 : 1
    if (fa !== fb) return fa - fb
    return Date.parse(b.createdAt) - Date.parse(a.createdAt)
  })
}

function pluralRu(n: number, forms: [string, string, string]): string {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return forms[0]
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1]
  return forms[2]
}

/**
 * «Сегодня», «Вчера», «3 дня назад», «2 недели назад», «больше месяца назад» — по календарным
 * дням Челябинска (UTC+5 без летнего времени), а не по 24-часовым интервалам.
 */
export function relativeAge(iso: string, now: Date = new Date()): string {
  const DAY = 24 * 60 * 60 * 1000
  const OFFSET = 5 * 60 * 60 * 1000
  const day = (d: Date) => Math.floor((d.getTime() + OFFSET) / DAY)
  const diff = day(now) - day(new Date(iso))
  if (diff <= 0) return 'Сегодня'
  if (diff === 1) return 'Вчера'
  if (diff < 7) return `${diff} ${pluralRu(diff, ['день', 'дня', 'дней'])} назад`
  if (diff < 30) {
    const w = Math.floor(diff / 7)
    return w === 1 ? 'Неделю назад' : `${w} ${pluralRu(w, ['неделю', 'недели', 'недель'])} назад`
  }
  return 'Больше месяца назад'
}

/** Активное объявление «Продам» — входит в лимит MAX_ACTIVE_SELL_LISTINGS. */
export const isActiveSell = (l: { type: string; status: string }) =>
  l.type === 'sell' && (l.status === 'pending' || l.status === 'published')

/** Можно ли разместить ещё одно «Продам»: считаем активные (на проверке и опубликованные). */
export function canAddSellListing(mine: readonly { type: string; status: string }[]): boolean {
  return mine.filter(isActiveSell).length < MAX_ACTIVE_SELL_LISTINGS
}

// --- Проверка формы «Разместить» ---

export type ListingInput = {
  type: ListingType
  title: string
  body: string
  price: number | null
  category: ListingCategory
  district: DistrictValue
  contactKind: ListingContactKind
  contactValue: string
}

export type ListingInputErrors = Partial<Record<keyof ListingInput | 'photos', string>>

/**
 * Разбор и проверка полей формы. Возвращает либо готовые данные, либо тексты ошибок по полям.
 * Те же правила проверяет коллекция; здесь — понятные сообщения до похода в БД.
 */
export function parseListingInput(
  raw: Record<string, string | undefined>,
): { ok: true; data: ListingInput } | { ok: false; errors: ListingInputErrors } {
  const errors: ListingInputErrors = {}
  const s = (k: string) => (raw[k] ?? '').trim()

  const type = s('type')
  if (!isListingType(type)) errors.type = 'Выберите тип объявления'
  const title = s('title')
  if (title.length < 3) errors.title = 'Напишите, что вы отдаёте или ищете'
  else if (title.length > 120) errors.title = 'Не длиннее 120 символов'
  const body = s('body')
  if (body.length < 10) errors.body = 'Опишите подробнее: размер, состояние, где забрать'
  else if (body.length > 3000) errors.body = 'Не длиннее 3000 символов'

  let price: number | null = null
  if (type === 'sell') {
    const p = s('price').replace(/\s/g, '')
    if (!p) errors.price = 'Укажите цену'
    else if (!/^\d{1,7}$/.test(p)) errors.price = 'Цена — целое число рублей'
    else price = Number(p)
  }

  const category = s('category')
  if (!isListingCategory(category)) errors.category = 'Выберите категорию'
  const district = s('district')
  if (!isDistrict(district)) errors.district = 'Выберите район'

  const contactKind = s('contactKind')
  let contactValue = s('contactValue')
  if (contactKind !== 'phone' && contactKind !== 'vk') errors.contactKind = 'Выберите способ связи'
  else if (!contactValue)
    errors.contactValue = contactKind === 'vk' ? 'Укажите ссылку на страницу VK' : 'Укажите телефон'
  else if (contactKind === 'vk') {
    const vk = normalizeVk(contactValue)
    if (!vk) errors.contactValue = 'Ссылка вида vk.com/имя'
    else contactValue = vk
  } else {
    const phone = normalizePhone(contactValue)
    if (!phone) errors.contactValue = 'Телефон вида +7 900 000-00-00'
    else contactValue = phone
  }

  if (Object.keys(errors).length) return { ok: false, errors }
  return {
    ok: true,
    data: {
      type: type as ListingType,
      title,
      body,
      price,
      category: category as ListingCategory,
      district: district as DistrictValue,
      contactKind: contactKind as ListingContactKind,
      contactValue,
    },
  }
}
