import { randomUUID } from 'node:crypto'

import { MAX_ACTIVE_SELL_LISTINGS, type ListingInput } from '@/lib/listings/options'
import type { User } from '@/payload-types'

import { getPayloadClient } from './payload'

/**
 * Создание объявления от имени пользовательницы. Модуль только для сервера.
 * Права — access коллекций (overrideAccess: false + user): создавать может только вошедшая,
 * статус всегда pending (хук listingStatusWorkflow), лимит «Продам» — хук limitActiveSellListings.
 * Фото уже прошли prepareListingPhoto (без EXIF); имя файла — случайное, исходное не храним.
 */

export class ListingCreateError extends Error {
  constructor(public code: 'sell_limit' | 'failed') {
    super(code)
  }
}

export async function countActiveSell(user: User): Promise<number> {
  const payload = await getPayloadClient()
  const { totalDocs } = await payload.count({
    collection: 'listings',
    where: {
      and: [
        { author: { equals: user.id } },
        { type: { equals: 'sell' } },
        { status: { in: ['pending', 'published'] } },
      ],
    },
    overrideAccess: false,
    user,
  })
  return totalDocs
}

export async function createListing(
  user: User,
  input: ListingInput,
  photos: Buffer[],
): Promise<number> {
  const payload = await getPayloadClient()

  // Лимит проверяем до загрузки фото, чтобы не оставлять «сирот» в media. Окончательно — хук коллекции.
  if (input.type === 'sell' && (await countActiveSell(user)) >= MAX_ACTIVE_SELL_LISTINGS) {
    throw new ListingCreateError('sell_limit')
  }

  const mediaIds: number[] = []
  try {
    for (const data of photos) {
      const media = await payload.create({
        collection: 'media',
        data: { alt: '' },
        file: {
          data,
          mimetype: 'image/webp',
          name: `listing-${randomUUID()}.webp`,
          size: data.byteLength,
        },
        overrideAccess: false,
        user,
      })
      mediaIds.push(media.id)
    }
    const listing = await payload.create({
      collection: 'listings',
      data: {
        type: input.type,
        price: input.type === 'sell' ? input.price : null,
        category: input.category,
        title: input.title,
        body: input.body,
        district: input.district,
        contactKind: input.contactKind,
        contactValue: input.contactValue,
        photos: mediaIds,
        status: 'pending',
      },
      overrideAccess: false,
      user,
    })
    return listing.id
  } catch (err) {
    // Объявление не создалось — убираем загруженные фото (загрузившая может удалять свои).
    for (const id of mediaIds) {
      await payload
        .delete({ collection: 'media', id, overrideAccess: false, user })
        .catch(() => undefined)
    }
    const message = err instanceof Error ? err.message : ''
    if (/активных объявлений «Продам»/.test(message) || hasSellLimitError(err))
      throw new ListingCreateError('sell_limit')
    throw err
  }
}

function hasSellLimitError(err: unknown): boolean {
  const data = (err as { data?: { errors?: { message?: string }[] } } | null)?.data
  return Boolean(data?.errors?.some((e) => e.message?.includes('«Продам»')))
}
