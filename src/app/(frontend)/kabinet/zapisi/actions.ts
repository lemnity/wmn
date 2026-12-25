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
  if (!user) redirect(`/vhod?next=${encodeURIComponent('/kabinet/zapisi')}`)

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
