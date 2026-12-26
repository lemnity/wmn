import { codeChallengeS256, generateCodeVerifier, generateState } from '@/lib/auth/pkce'
import { safeNext } from '@/lib/auth/safeNext'
import { encodeVkFlow, VK_FLOW_TTL_SEC, vkFlowCookie } from '@/lib/auth/vkFlow'
import { buildVkAuthorizeUrl, getVkConfig } from '@/lib/auth/vkId'

/** GET /api/auth/vk/start?next=… — начало входа через VK ID. Без VK_CLIENT_ID/VK_REDIRECT_URI — 404. */
export async function GET(request: Request) {
  const config = getVkConfig()
  if (!config) return new Response('Not Found', { status: 404 })

  const next = safeNext(new URL(request.url).searchParams.get('next'))
  const state = generateState()
  const verifier = generateCodeVerifier()
  const url = buildVkAuthorizeUrl(config, { state, codeChallenge: codeChallengeS256(verifier) })

  const headers = new Headers({ location: url, 'cache-control': 'no-store' })
  headers.append('set-cookie', vkFlowCookie(encodeVkFlow({ state, verifier, next }), VK_FLOW_TTL_SEC))
  return new Response(null, { status: 302, headers })
}

