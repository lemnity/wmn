'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ValidationError } from 'payload'

import { getPayloadClient } from '@/data/payload'
import { getSessionDoc } from '@/data/session'
import { SLUG_RE } from '@/lib/events'

export type RegisterState = { status: 'idle' } | { status: 'error'; message: string }

/**
 * Запись на бесплатное мероприятие от имени вошедшей пользовательницы.
 * Лимит мест, дубли, прошедшие и платные события проверяет хук коллекции под блокировкой —
 * здесь только понятные сообщения.
 */
export async function registerForEvent(slug: string, _prev: RegisterState): Promise<RegisterState> {
  if (!SLUG_RE.test(slug)) redirect('/sobytiya')
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/sobytiya/${slug}`)}`)
  if (user.quietMode) redirect('/')

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'events',
    where: { slug: { equals: slug } },
    depth: 0,
    limit: 1,
    pagination: false,
    select: { slug: true },
    overrideAccess: false,
  })
  const event = docs[0]
  if (!event) return { status: 'error', message: 'Мероприятие не найдено. Возможно, его отменили.' }

  try {
    await payload.create({
      collection: 'event-registrations',
      data: { event: event.id },
      overrideAccess: false,
      user,
    })
  } catch (err) {
    if (err instanceof ValidationError) {
      const first = err.data.errors[0]
      // Наши проверки пишут в поле event; другое поле — это уникальный индекс (user, event) при гонке.
      if (first && first.path !== 'event') redirect(`/sobytiya/${slug}?zapis=ok`)
      return { status: 'error', message: first?.message ?? 'Записаться не получилось.' }
    }
    // Уникальный индекс (user, event) сработал при гонке двух нажатий — запись уже есть.
    if (isUniqueViolation(err)) redirect(`/sobytiya/${slug}?zapis=ok`)
    payload.logger.error({ err, msg: `Не удалось записать на мероприятие ${event.id}, пользователь ${user.id}` })
    return { status: 'error', message: 'Не получилось записаться. Проверьте интернет и попробуйте ещё раз.' }
  }

  revalidatePath('/kabinet/zapisi')
  redirect(`/sobytiya/${slug}?zapis=ok`)
}

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } } | null
  return e?.code === '23505' || e?.cause?.code === '23505'
}
