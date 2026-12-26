import { APIError, ValidationError } from 'payload'
import type { CollectionBeforeChangeHook } from 'payload'

import { isEditorOrAdminUser, relId } from '@/access/roles'
import { LISTING_TTL_DAYS, MAX_ACTIVE_SELL_LISTINGS } from '@/lib/listings/options'

export { LISTING_TTL_DAYS, MAX_ACTIVE_SELL_LISTINGS }

/** Статусы, которые автор может выставить сам. */
const AUTHOR_STATUSES = new Set(['pending', 'closed'])
/** Активные объявления — учитываются в лимите. */
const ACTIVE_STATUSES = ['pending', 'published']
/** Поля, правка которых автором отправляет объявление на повторную модерацию. */
const CONTENT_FIELDS = ['type', 'price', 'category', 'title', 'body', 'photos', 'district', 'contactKind', 'contactValue']

const stable = (value: unknown): string =>
  JSON.stringify(Array.isArray(value) ? value.map((item) => relId(item) ?? item) : (relId(value) ?? value ?? null))

/**
 * Модерация: автор не может опубликовать или отклонить объявление; правка опубликованного
 * или отклонённого объявления отправляет его на повторную модерацию.
 * При публикации expiresAt = сейчас + 30 дней.
 */
export const listingStatusWorkflow: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
  const next = { ...data }
  const moderator = isEditorOrAdminUser(req.user)
  const prevStatus: string | undefined = originalDoc?.status

  if (req.user && !moderator) {
    if (operation === 'create') {
      next.status = 'pending'
    } else {
      const requested: string | undefined = data.status
      if (requested && requested !== prevStatus && !AUTHOR_STATUSES.has(requested)) {
        throw new APIError('Опубликовать или отклонить объявление может только модератор.', 403, null, true)
      }
      const contentChanged = CONTENT_FIELDS.some(
        (key) => key in data && stable(data[key]) !== stable(originalDoc?.[key]),
      )
      if (contentChanged && (prevStatus === 'published' || prevStatus === 'rejected')) {
        next.status = 'pending'
      }
    }
  }

  const type = next.type ?? originalDoc?.type
  if (type && type !== 'sell' && (next.price ?? originalDoc?.price) != null) next.price = null

  const status = next.status ?? prevStatus
  if (status === 'published' && prevStatus !== 'published') {
    next.expiresAt = new Date(Date.now() + LISTING_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString()
    next.expiryReminderSentAt = null
  }

  return next
}

/** Не больше 10 активных объявлений «Продам» у одного автора. */
export const limitActiveSellListings: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const type = data.type ?? originalDoc?.type
  const status = data.status ?? originalDoc?.status ?? 'pending'
  if (type !== 'sell' || !ACTIVE_STATUSES.includes(status)) return data
  // Лимит проверяем, только когда объявление становится активным «Продам» (создание, смена типа или статуса).
  const wasActiveSell = originalDoc?.type === 'sell' && ACTIVE_STATUSES.includes(originalDoc?.status)
  if (wasActiveSell) return data
  const author = relId(data.author ?? originalDoc?.author)
  if (author === null) return data

  const { totalDocs } = await req.payload.count({
    collection: 'listings',
    overrideAccess: true,
    req,
    where: {
      and: [
        { author: { equals: author } },
        { type: { equals: 'sell' } },
        { status: { in: ACTIVE_STATUSES } },
        ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
      ],
    },
  })

  if (totalDocs >= MAX_ACTIVE_SELL_LISTINGS) {
    throw new ValidationError(
      {
        collection: 'listings',
        errors: [
          {
            path: 'type',
            message: `Можно держать не больше ${MAX_ACTIVE_SELL_LISTINGS} активных объявлений «Продам». Закройте одно из старых, чтобы разместить новое.`,
          },
        ],
        req,
      },
      req.t,
    )
  }
  return data
}
