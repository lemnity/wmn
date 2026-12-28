import type { Where } from 'payload'
import { cache } from 'react'

import { specialistsContactsPaid } from '@/hooks/specialists'
import { specialistWhere, type SpecialistFilters } from '@/lib/specialists/filters'
import { pickRandom } from '@/lib/specialists/gallery'
import {
  SPECIALIZATIONS,
  isFormat,
  isSpecialization,
  type FormatValue,
  type SpecializationValue,
} from '@/lib/specialists/specializations'
import type { Specialist, User } from '@/payload-types'

import { toLocalDay } from './dates'
import { DISTRICTS } from './labels'
import { getPayloadClient, publicRead } from './payload'

/**
 * Каталог помогающих специалистов (screens.md 3.26–3.29). Модуль только для сервера.
 *
 * Список читаем как гость: контакты в нём не нужны. Карточку — от имени текущей пользовательницы
 * (`overrideAccess: false` + `user`): field access коллекции сам решает, отдавать ли контакты.
 * Видимость (published + verifiedAt) задаёт access коллекции; для карточки дублируем условие в where,
 * чтобы редактор, открыв ссылку на черновик, тоже получил 404, как все.
 */

export type SpecialistContactsView = {
  phone: string | null
  vk: string | null
  website: string | null
}

export type SpecialistListItem = {
  id: string
  slug: string
  name: string
  specializations: SpecializationValue[]
  /** Короткие названия районов: «Ленинский», «Область». */
  districts: string[]
  formats: FormatValue[]
  experienceYears: number | null
  priceFrom: string | null
  isSponsored: boolean
  /** `YYYY-MM-DD` по Челябинску. */
  verifiedAt: string
  photoUrl: string | null
}

/** Строка каталога: контакты есть, только если сервер их отдал (field access). */
export type SpecialistCatalogItem = SpecialistListItem & {
  contacts: SpecialistContactsView | null
}

export type SpecialistDetailView = SpecialistListItem & {
  about: string
  education: string | null
  massageNonMedical: boolean
  adAdvertiser: string | null
  adErid: string | null
  /** null — сервер контакты не отдал (нет доступа). */
  contacts: SpecialistContactsView | null
}

const PUBLISHED: Where[] = [{ status: { equals: 'published' } }, { verifiedAt: { exists: true } }]

function photoUrl(photo: Specialist['photo']): string | null {
  if (!photo || typeof photo !== 'object') return null
  return photo.sizes?.thumbnail?.url ?? photo.url ?? null
}

function toListItem(doc: Specialist): SpecialistListItem {
  return {
    id: String(doc.id),
    slug: doc.slug,
    name: doc.name,
    specializations: (doc.specializations ?? []).filter(isSpecialization),
    districts: (doc.districts ?? []).map((d) => DISTRICTS.find((x) => x.value === d)?.short ?? d),
    formats: (doc.formats ?? []).filter(isFormat),
    experienceYears: doc.experienceYears ?? null,
    priceFrom: doc.priceFrom?.trim() || null,
    isSponsored: Boolean(doc.isSponsored),
    verifiedAt: doc.verifiedAt ? toLocalDay(doc.verifiedAt) : '',
    photoUrl: photoUrl(doc.photo),
  }
}

/** Нет доступа — Payload убирает группу contacts из ответа целиком. */
function contactsOf(doc: Specialist): SpecialistContactsView | null {
  if (!('contacts' in doc) || !doc.contacts) return null
  const c = {
    phone: doc.contacts.phone?.trim() || null,
    vk: doc.contacts.vk?.trim() || null,
    website: doc.contacts.website?.trim() || null,
  }
  return c.phone || c.vk || c.website ? c : null
}

export const listSpecialists = cache(
  async (filters: SpecialistFilters = {}): Promise<SpecialistListItem[]> => {
    const payload = await getPayloadClient()
    const where = specialistWhere(filters) as Where
    const { docs } = await payload.find({
      collection: 'specialists',
      where: { and: [...PUBLISHED, ...(where.and ? (where.and as Where[]) : [])] },
      sort: 'name',
      depth: 1,
      limit: 200,
      pagination: false,
      ...publicRead,
    })
    return docs.map(toListItem)
  },
)

/**
 * Каталог с контактами: читаем от имени пользовательницы (`overrideAccess: false` + `user`) —
 * field access сам решает, отдавать ли contacts. Гостю и без доступа contacts = null.
 */
export async function listSpecialistsForViewer(
  filters: SpecialistFilters,
  user: User | null,
): Promise<SpecialistCatalogItem[]> {
  if (!user) return (await listSpecialists(filters)).map((s) => ({ ...s, contacts: null }))
  const payload = await getPayloadClient()
  const where = specialistWhere(filters) as Where
  const { docs } = await payload.find({
    collection: 'specialists',
    where: { and: [...PUBLISHED, ...(where.and ? (where.and as Where[]) : [])] },
    sort: 'name',
    depth: 1,
    limit: 200,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return docs.map((doc) => ({ ...toListItem(doc), contacts: contactsOf(doc) }))
}

/**
 * До `n` случайных опубликованных специалистов — галерея на главной. Перемешивает сервер на каждый
 * запрос (Math.random, Фишер–Йетс); клиент получает готовый порядок, поэтому гидратация не расходится.
 */
export async function listRandomSpecialists(
  n: number,
  filters: SpecialistFilters = {},
): Promise<SpecialistListItem[]> {
  return pickRandom(await listSpecialists(filters), n)
}

/** Сколько опубликованных специалистов по каждому направлению — для плиток каталога. */
export const countBySpecialization = cache(
  async (): Promise<Record<SpecializationValue, number>> => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'specialists',
      where: { and: PUBLISHED },
      depth: 0,
      limit: 500,
      pagination: false,
      select: { specializations: true },
      ...publicRead,
    })
    const counts = Object.fromEntries(SPECIALIZATIONS.map((s) => [s.value, 0])) as Record<
      SpecializationValue,
      number
    >
    for (const d of docs)
      for (const s of d.specializations ?? []) if (isSpecialization(s)) counts[s] += 1
    return counts
  },
)

export async function getSpecialistBySlug(
  slug: string,
  user: User | null,
): Promise<SpecialistDetailView | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'specialists',
    where: { and: [{ slug: { equals: slug } }, ...PUBLISHED] },
    depth: 1,
    limit: 1,
    overrideAccess: false,
    ...(user ? { user } : {}),
  })
  const doc = docs[0]
  if (!doc) return null
  // Нет доступа — Payload убирает группу contacts из ответа целиком. Пустая группа при доступе —
  // «Контакты уточняются», поэтому здесь не схлопываем её в null, как в каталоге.
  const contacts =
    'contacts' in doc && doc.contacts
      ? {
          phone: doc.contacts.phone?.trim() || null,
          vk: doc.contacts.vk?.trim() || null,
          website: doc.contacts.website?.trim() || null,
        }
      : null
  return {
    ...toListItem(doc),
    about: doc.about,
    education: doc.education?.trim() || null,
    massageNonMedical: Boolean(doc.massageNonMedical),
    adAdvertiser: doc.adAdvertiser?.trim() || null,
    adErid: doc.adErid?.trim() || null,
    contacts,
  }
}

/** Платный ли сейчас доступ к контактам (для текстов пейволла; решение всё равно за сервером). */
export function contactsArePaid(): boolean {
  return specialistsContactsPaid()
}

/** Действующий доступ текущей пользовательницы: дата окончания или null. */
export async function getActiveAccessUntil(user: User): Promise<string | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'accesses',
    where: { validUntil: { greater_than: new Date().toISOString() } },
    sort: '-validUntil',
    depth: 0,
    limit: 1,
    overrideAccess: false,
    user,
  })
  return docs[0] ? toLocalDay(docs[0].validUntil) : null
}
