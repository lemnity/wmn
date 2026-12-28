import { getPayloadClient } from '@/data/payload'
import { isSameOrigin, json, readJson } from '@/lib/auth/http'
import { clientIp } from '@/lib/auth/ip'
import { requestLoginCode } from '@/lib/auth/loginCode'
import { MINUTE_MS } from '@/lib/auth/rateLimit'

/** POST /api/auth/code {email} — отправить одноразовый код. Ответ не раскрывает, есть ли аккаунт. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const body = await readJson(request)
  if (!body) return json({ error: 'invalid_email' }, 400)

  const payload = await getPayloadClient()
  const result = await requestLoginCode(payload, { email: body.email, ip: clientIp(request.headers) })

  switch (result.status) {
    case 'sent':
      return json({ ok: true, resendAfterSec: MINUTE_MS / 1000 })
    case 'invalid_email':
      return json({ error: 'invalid_email' }, 400)
    case 'rate_limited':
      return json({ error: 'rate_limited', retryAfterSec: result.retryAfterSec }, 429, {
        'retry-after': String(result.retryAfterSec),
      })
    case 'send_failed':
      return json({ error: 'send_failed' }, 503)
  }
}
