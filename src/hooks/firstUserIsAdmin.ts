import type { CollectionBeforeChangeHook } from 'payload'

/**
 * Роль admin получает только первый пользователь, созданный через штатную форму
 * «Создать первого пользователя» в /admin (эндпоинт /api/users/first-register,
 * который Payload сам блокирует, если пользователи уже есть).
 *
 * Пользователей, которых сервер создаёт при входе по коду или через VK ID, хук
 * не повышает: иначе на свежем продакшене админом стала бы первая вошедшая женщина.
 */
export const firstUserIsAdmin: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  if (!req.url?.includes('/first-register')) return data
  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true, req })
  return totalDocs === 0 ? { ...data, role: 'admin' } : data
}
