import { getPayloadClient } from '@/data/payload'
import { afterLoginPath, hasConsent } from '@/lib/auth/consents'
import { redirectTo } from '@/lib/auth/http'
import { issueSession } from '@/lib/auth/session'
import { findOrCreateUserByVk } from '@/lib/auth/users'
import { decodeVkFlow, readCookie, statesMatch, VK_FLOW_COOKIE, vkFlowCookie } from '@/lib/auth/vkFlow'
import { fetchVkProfile, getVkConfig, needsRealEmail } from '@/lib/auth/vkId'

/**
 * GET /api/auth/vk/callback?code&state&device_id — возврат с id.vk.com.
 * Сверяем state из cookie, меняем код на профиль (PKCE), находим/связываем/создаём пользователя, выдаём сессию.
 */
export async function GET(request: Request) {
  const config = getVkConfig()
  if (!config) return new Response('Not Found', { status: 404 })

  const params = new URL(request.url).searchParams
  const flow = decodeVkFlow(readCookie(request.headers, VK_FLOW_COOKIE))
  const clearFlow = vkFlowCookie('', 0)
  const fail = () => redirectTo('/login?oshibka=vk', [clearFlow])

  const code = params.get('code')
  const state = params.get('state')
  const deviceId = params.get('device_id')
  if (params.get('error') || !flow || !code || !state || !deviceId || !statesMatch(state, flow.state)) return fail()

  const payload = await getPayloadClient()
  try {
    const profile = await fetchVkProfile(config, { code, codeVerifier: flow.verifier, deviceId, state })
    const { user } = await findOrCreateUserByVk(payload, profile)
    const { cookie } = await issueSession(payload, user.id)
    let next = afterLoginPath(await hasConsent(payload, user.id, 'pd'), flow.next)
    // VK не отдал почту — после согласий попросим её в профиле (экран профиля — зона кабинета).
    if (needsRealEmail(user.email) && next === flow.next) next = '/kabinet?nuzhen-email=1'
    return redirectTo(next, [cookie, clearFlow])
  } catch (err) {
    payload.logger.error({ msg: 'vk id login failed', step: err instanceof Error ? err.name : 'unknown' })
    return fail()
  }
}
