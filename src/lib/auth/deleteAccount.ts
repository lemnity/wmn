import type { Payload, Where } from 'payload'

/**
 * Удаление аккаунта одной кнопкой (rules.md 2.5, 152-ФЗ): все личные записи, затем пользователь.
 *
 * Платежи (`payments`) и доступы (`accesses`) не удаляем: платёжные документы обязаны храниться
 * по закону о бухучёте; связь с пользователем обнуляется внешним ключом (ON DELETE SET NULL),
 * так что они перестают указывать на человека. Подробности — docs/auth.md.
 *
 * Модуль только для сервера.
 */

type Target = { collection: Parameters<Payload['delete']>[0]['collection']; field: string }

export const PERSONAL_COLLECTIONS: Target[] = [
  { collection: 'diary-entries', field: 'user' },
  // Анализы: сначала показатели, затем бланки — вместе с ними уходят зашифрованные файлы.
  { collection: 'lab-values', field: 'user' },
  { collection: 'lab-documents', field: 'user' },
  { collection: 'excursion-requests', field: 'user' },
  { collection: 'event-registrations', field: 'user' },
  { collection: 'specialist-bookings', field: 'user' },
  { collection: 'listings', field: 'author' },
  { collection: 'listing-reports', field: 'reporter' },
  { collection: 'notification-channels', field: 'user' },
  { collection: 'task-completions', field: 'user' },
  { collection: 'ai-quotas', field: 'user' },
  { collection: 'consents', field: 'user' },
]

export async function deleteAccount(payload: Payload, userId: number): Promise<void> {
  const user = await payload.findByID({ collection: 'users', id: userId, depth: 0, overrideAccess: true })

  for (const { collection, field } of PERSONAL_COLLECTIONS) {
    const where: Where = { [field]: { equals: userId } }
    await payload.delete({ collection, where, overrideAccess: true })
  }

  // Фото объявлений. У персонала и редакторов загрузки — это контент сайта, его не трогаем.
  if (user.role === 'user') {
    await payload.delete({ collection: 'media', where: { uploadedBy: { equals: userId } }, overrideAccess: true })
  }

  // Последним — сама пользовательница: вместе с ней каскадом уходят её сессии.
  await payload.delete({ collection: 'users', id: userId, overrideAccess: true })
  payload.logger.info({ msg: 'account deleted', userId })
}
