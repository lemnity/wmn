import type { Where } from 'payload'
import { cache } from 'react'

import { relId } from '@/access/roles'
import {
  listingFilterWhere,
  sortListings,
  type ListingCategory,
  type ListingContactKind,
  type ListingFilters,
  type ListingStatus,
  type ListingType,
} from '@/lib/listings/options'
import type { Listing, Media, User } from '@/payload-types'

import { DISTRICTS } from './labels'
import { getPayloadClient, publicRead } from './payload'

/**
 * Доска объявлений (screens.md 3.14). Модуль только для сервера.
 *
 * Права решает access коллекции Listings: гость и чужие видят только published, автор — ещё и свои.
 * Ленту и карточку читаем от имени текущей пользовательницы (`overrideAccess: false` + `user`) —
 * поле contactValue закрыто field access (isLoggedInField), поэтому гостю оно просто не приходит.
 * Для ленты и карточки дублируем published + не истёкшие в where, чтобы и автор, и редактор видели
 * в публичной части ровно то же, что все. Автора наружу не отдаём — только признак «моё».
 */

export type ListingPhotoView = {
  url: string
  thumbUrl: string
  width: number | null
  height: number | null
}

export type ListingListItem = {
  id: string
  type: ListingType
  category: ListingCategory
  title: string
  price: number | null
  /** Короткое название района: «Ленинский», «Область». */
  district: string
  createdAt: string
  photo: ListingPhotoView | null
}

export type ListingContactView = { kind: ListingContactKind; value: string }

export type ListingDetailView = ListingListItem & {
  body: string
  photos: ListingPhotoView[]
  expiresAt: string | null
  /** null — сервер контакт не отдал (гость). */
  contact: ListingContactView | null
  isMine: boolean
  /** Опубликовано и не истекло — видно всем. false бывает только у автора (своё на проверке и т. п.). */
  isPublic: boolean
  status: ListingStatus
}

export type MyListingView = ListingListItem & {
  status: ListingStatus
  rejectionReason: string | null
  expiresAt: string | null
}

const ID_RE = /^\d{1,12}$/

function publishedNow(now: Date = new Date()): Where[] {
  return [{ status: { equals: 'published' } }, { expiresAt: { greater_than: now.toISOString() } }]
}

function photoView(p: number | Media | null | undefined): ListingPhotoView | null {
  if (!p || typeof p !== 'object' || !p.url) return null
  return {
    url: p.sizes?.card?.url ?? p.url,
    thumbUrl: p.sizes?.thumbnail?.url ?? p.sizes?.card?.url ?? p.url,
    width: p.sizes?.card?.width ?? p.width ?? null,
    height: p.sizes?.card?.height ?? p.height ?? null,
  }
}

function photosOf(doc: Listing): ListingPhotoView[] {
  return (doc.photos ?? []).map(photoView).filter((p): p is ListingPhotoView => p !== null)
}

function toListItem(doc: Listing): ListingListItem {
  return {
    id: String(doc.id),
    type: doc.type,
    category: doc.category,
    title: doc.title,
    price: doc.type === 'sell' ? (doc.price ?? null) : null,
    district: DISTRICTS.find((d) => d.value === doc.district)?.short ?? doc.district,
    createdAt: doc.createdAt,
    photo: photosOf(doc)[0] ?? null,
  }
}

/** Нет доступа — Payload убирает contactValue из ответа. */
function contactOf(doc: Listing): ListingContactView | null {
  if (!('contactValue' in doc) || !doc.contactValue?.trim()) return null
  return { kind: doc.contactKind, value: doc.contactValue.trim() }
}

/** Связи users не раскрываем: автор нужен только как id. */
const POPULATE = { users: { updatedAt: true as const } }

/** Лента: опубликованные и не истёкшие, бесплатные первыми, потом свежие. */
export const listPublishedListings = cache(
  async (filters: ListingFilters = {}): Promise<ListingListItem[]> => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'listings',
      where: { and: [...publishedNow(), ...(listingFilterWhere(filters) as Where[])] },
      sort: '-createdAt',
      depth: 1,
      populate: POPULATE,
      limit: 200,
      pagination: false,
      ...publicRead,
    })
    return sortListings(docs.map(toListItem))
  },
)

/** Свежие опубликованные — лента на главной (без приоритета бесплатных: «что нового»). */
export async function listFreshListings(n: number): Promise<ListingListItem[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'listings',
    where: { and: publishedNow() },
    sort: '-createdAt',
    depth: 1,
    populate: POPULATE,
    limit: n,
    pagination: false,
    ...publicRead,
  })
  return docs.map(toListItem)
}

/**
 * Карточка объявления от имени пользовательницы. Чужое неопубликованное или истёкшее — null (404).
 * Своё неопубликованное автор видит (из «Моих объявлений»), но без контакта-кнопки «Пожаловаться».
 */
export async function getListingForViewer(
  id: string,
  user: User | null,
): Promise<ListingDetailView | null> {
  if (!ID_RE.test(id)) return null
  const payload = await getPayloadClient()
  const published = { and: publishedNow() }
  const where: Where = user
    ? {
        and: [{ id: { equals: Number(id) } }, { or: [published, { author: { equals: user.id } }] }],
      }
    : { and: [{ id: { equals: Number(id) } }, published] }
  const { docs } = await payload.find({
    collection: 'listings',
    where,
    depth: 1,
    populate: POPULATE,
    limit: 1,
    pagination: false,
    overrideAccess: false,
    ...(user ? { user } : {}),
  })
  const doc = docs[0]
  if (!doc) return null
  return {
    ...toListItem(doc),
    body: doc.body,
    photos: photosOf(doc),
    expiresAt: doc.expiresAt ?? null,
    contact: contactOf(doc),
    isMine: Boolean(user && String(relId(doc.author)) === String(user.id)),
    isPublic: doc.status === 'published' && Boolean(doc.expiresAt && Date.parse(doc.expiresAt) > Date.now()),
    status: doc.status,
  }
}

/** «Мои объявления»: все статусы, свежие сверху. */
export async function listMyListings(user: User): Promise<MyListingView[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'listings',
    where: { author: { equals: user.id } },
    sort: '-createdAt',
    depth: 1,
    populate: POPULATE,
    limit: 100,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return docs.map((doc) => ({
    ...toListItem(doc),
    status: doc.status,
    rejectionReason: doc.status === 'rejected' ? doc.rejectionReason?.trim() || null : null,
    expiresAt: doc.expiresAt ?? null,
  }))
}
