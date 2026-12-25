import { getPayloadClient } from '@/data/payload'
import { afterLoginPath, hasConsent } from '@/lib/auth/consents'
import { isSameOrigin, json, readJson } from '@/lib/auth/http'
import { verifyLoginCode } from '@/lib/auth/loginCode'
import { safeNext } from '@/lib/auth/safeNext'
import { issueSession } from '@/lib/auth/session'

/**
 * POST /api/auth/verify {email, code, next?} — проверить код и выдать сессию Payload (cookie payload-token).
 * Ответ: { next } — куда перейти: /soglasiya, если согласия на ПДн ещё нет, иначе безопасный next или «/».
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const body = await readJson(request)
  if (!body) return json({ error: 'invalid_input' }, 400)

  const payload = await getPayloadClient()
  const result = await verifyLoginCode(payload, { email: body.email, code: body.code })

  switch (result.status) {
    case 'ok': {
      const { cookie } = await issueSession(payload, result.user.id)
      const next = afterLoginPath(await hasConsent(payload, result.user.id, 'pd'), safeNext(body.next))
      return json({ next }, 200, { 'set-cookie': cookie })
    }
    case 'invalid':
      return json({ error: 'invalid', attemptsLeft: result.attemptsLeft }, 400)
    case 'expired':
      return json({ error: 'expired' }, 400)
    case 'too_many_attempts':
      return json({ error: 'too_many_attempts' }, 429)
    case 'invalid_input':
      return json({ error: 'invalid_input' }, 400)
  }
}
