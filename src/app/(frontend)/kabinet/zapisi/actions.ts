'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { getPayloadClient } from '@/data/payload'
import { getSessionDoc } from '@/data/session'

export type CancelState = { status: 'idle' } | { status: 'error'; message: string } | { status: 'ok' }

/**
 * Отмена своей новой заявки. Удалять можно только свою заявку в статусе «Новая» —
 * это проверяет access коллекции (delete), а не этот код.
 */
export async function cancelExcursionRequest(_prev: CancelState, formData: FormData): Promise<CancelState> {
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent('/kabinet/zapisi')}`)

  const id = formData.get('id')
  if (typeof id !== 'string' || !/^\d+$/.test(id)) return { status: 'error', message: 'Заявка не найдена.' }

  const payload = await getPayloadClient()
  const result = await payload.delete({
    collection: 'excursion-requests',
    where: { id: { equals: Number(id) } },
    overrideAccess: false,
    user,
  })
  if (result.docs.length === 0) {
    return {
      status: 'error',
      message: 'Эту заявку уже нельзя отменить. Если роддом её подтвердил — позвоните, чтобы освободить место.',
    }
  }
  revalidatePath('/kabinet/zapisi')
  return { status: 'ok' }
}

/**
 * Отмена своей записи на мероприятие. Чужую запись не даст удалить access коллекции,
 * запись на прошедшее мероприятие — хук beforeDelete.
 */
export async function cancelEventRegistration(_prev: CancelState, formData: FormData): Promise<CancelState> {
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent('/kabinet/zapisi')}`)

  const id = formData.get('id')
  if (typeof id !== 'string' || !/^\d+$/.test(id)) return { status: 'error', message: 'Запись не найдена.' }

  const payload = await getPayloadClient()
  const result = await payload.delete({
    collection: 'event-registrations',
    where: { and: [{ id: { equals: Number(id) } }, { payment: { exists: false } }] },
    overrideAccess: false,
    user,
  })
  if (result.docs.length === 0) {
    // Текст ошибки bulk-delete у Payload общий («поле недействительно») — показываем свой.
    return {
      status: 'error',
      message: 'Эту запись уже нельзя отменить: мероприятие прошло или запись отменена раньше.',
    }
  }
  revalidatePath('/kabinet/zapisi')
  revalidatePath('/sobytiya', 'layout')
  return { status: 'ok' }
}

/**
 * Отмена своей записи к специалисту: статус «Отменена», окно освобождается.
 * Чужую или уже закрытую запись не даст изменить access коллекции, прошедшую — хук.
 */
export async function cancelSpecialistBooking(_prev: CancelState, formData: FormData): Promise<CancelState> {
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent('/kabinet/zapisi')}`)

  const id = formData.get('id')
  if (typeof id !== 'string' || !/^\d+$/.test(id)) return { status: 'error', message: 'Запись не найдена.' }

  const payload = await getPayloadClient()
  const result = await payload.update({
    collection: 'specialist-bookings',
    where: { id: { equals: Number(id) } },
    data: { status: 'cancelled' },
    depth: 0,
    overrideAccess: false,
    user,
  })
  if (result.docs.length === 0) {
    return {
      status: 'error',
      message: 'Эту запись уже нельзя отменить: время прошло или запись закрыта раньше.',
    }
  }
  revalidatePath('/kabinet/zapisi')
  revalidatePath('/specialisty', 'layout')
  return { status: 'ok' }
}
