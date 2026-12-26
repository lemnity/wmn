import { getPayloadClient } from '@/data/payload'
import { isSameOrigin, json, redirectTo } from '@/lib/auth/http'
import { expiredSessionCookie, revokeCurrentSession } from '@/lib/auth/session'

/**
 * POST /api/auth/logout — выйти: отозвать сессию на сервере и снять cookie.
 * fetch с Accept: application/json получает { ok: true }, обычная форма — переход на главную.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const payload = await getPayloadClient()
  await revokeCurrentSession(payload, request.headers)
  const cookie = expiredSessionCookie(payload)
  if (request.headers.get('accept')?.includes('application/json')) {
    return json({ ok: true }, 200, { 'set-cookie': cookie })
  }
  return redirectTo('/', [cookie])
}
