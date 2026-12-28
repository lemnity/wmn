'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ValidationError } from 'payload'

import type { CancelState } from '@/app/(frontend)/kabinet/zapisi/actions'
import { getPayloadClient } from '@/data/payload'
import { getSessionDoc } from '@/data/session'
import { isReportReason } from '@/lib/listings/options'

export type ReportState =
  { status: 'idle' } | { status: 'error'; message: string } | { status: 'ok' }

const ID_RE = /^\d{1,12}$/

/**
 * Жалоба на объявление — только вошедшая. Дубль (одна жалоба на объявление от одной пользовательницы)
 * ловит хук коллекции; права на создание — access коллекции (overrideAccess: false + user).
 */
export async function reportListing(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const id = String(formData.get('id') ?? '')
  if (!ID_RE.test(id)) return { status: 'error', message: 'Объявление не найдено.' }
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/obyavleniya/${id}`)}`)
  if (user.quietMode) redirect('/')

  const reason = String(formData.get('reason') ?? '')
  if (!isReportReason(reason)) return { status: 'error', message: 'Выберите причину.' }
  const comment = String(formData.get('comment') ?? '')
    .trim()
    .slice(0, 1000)

  const payload = await getPayloadClient()
  // Жаловаться можно только на то, что пользовательница видит (опубликованное), и не на своё.
  const { docs } = await payload.find({
    collection: 'listings',
    where: { and: [{ id: { equals: Number(id) } }, { status: { equals: 'published' } }] },
    depth: 0,
    limit: 1,
    pagination: false,
    select: { author: true },
    overrideAccess: false,
    user,
  })
  const listing = docs[0]
  if (!listing) return { status: 'error', message: 'Объявление уже снято.' }
  if (String(listing.author) === String(user.id))
    return { status: 'error', message: 'Это ваше объявление.' }

  try {
    await payload.create({
      collection: 'listing-reports',
      data: { listing: listing.id, reason, comment: comment || undefined },
      overrideAccess: false,
      user,
    })
  } catch (err) {
    if (err instanceof ValidationError) {
      // Повторная жалоба — для пользовательницы это тоже «принято».
      return { status: 'ok' }
    }
    payload.logger.error({ msg: 'listing report failed', listingId: listing.id, userId: user.id })
    return {
      status: 'error',
      message: 'Не получилось отправить. Проверьте интернет и попробуйте ещё раз.',
    }
  }
  return { status: 'ok' }
}

/** «Снять» своё объявление: статус closed (автор может выставить сам — хук listingStatusWorkflow). */
export async function closeListing(_prev: CancelState, formData: FormData): Promise<CancelState> {
  const id = String(formData.get('id') ?? '')
  if (!ID_RE.test(id)) return { status: 'error', message: 'Объявление не найдено.' }
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent('/obyavleniya/moi')}`)

  const payload = await getPayloadClient()
  try {
    // access update = только автор (или модератор); чужое объявление вернёт ошибку доступа.
    await payload.update({
      collection: 'listings',
      id: Number(id),
      data: { status: 'closed' },
      overrideAccess: false,
      user,
    })
  } catch {
    return { status: 'error', message: 'Не получилось снять объявление. Попробуйте ещё раз.' }
  }
  revalidatePath('/obyavleniya')
  revalidatePath('/obyavleniya/moi')
  revalidatePath('/')
  return { status: 'ok' }
}
