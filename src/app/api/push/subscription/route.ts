import { removePushSubscription, savePushSubscription } from '@/data/notifications'
import { getPayloadClient } from '@/data/payload'
import { isSameOrigin, json, readJson } from '@/lib/auth/http'
import { parsePushSubscription } from '@/lib/notifications'
import type { User } from '@/payload-types'

/**
 * Push-подписка устройства (Web Push, VAPID). Только вошедшая пользовательница.
 * POST { subscription: PushSubscription.toJSON() } — сохранить (повтор обновляет ключи);
 * DELETE { endpoint } — отписать устройство. Хранение — notification-channels, от её имени.
 * Ни endpoint, ни ключи не попадают в логи и ответы.
 */

async function currentUser(request: Request): Promise<User | null> {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: request.headers })
  return user && user.collection === 'users' ? (user as User) : null
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const user = await currentUser(request)
  if (!user) return json({ error: 'unauthorized' }, 401)
  // В тихом режиме уведомления не включаем (rules.md 1.6).
  if (user.quietMode) return json({ error: 'quiet' }, 409)
  const body = await readJson(request)
  const subscription = parsePushSubscription(body?.subscription)
  if (!subscription) return json({ error: 'invalid_input' }, 400)
  try {
    await savePushSubscription(user, subscription)
  } catch {
    const payload = await getPayloadClient()
    payload.logger.error({ msg: 'push subscribe failed', userId: user.id })
    return json({ error: 'failed' }, 500)
  }
  return json({ ok: true })
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const user = await currentUser(request)
  if (!user) return json({ error: 'unauthorized' }, 401)
  const body = await readJson(request)
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint : ''
  if (!endpoint || endpoint.length > 2048) return json({ error: 'invalid_input' }, 400)
  const removed = await removePushSubscription(user, endpoint)
  return json({ ok: true, removed })
}
