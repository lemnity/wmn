import { timingSafeEqual } from 'node:crypto'

/**
 * Временная cookie OAuth-сценария VK ID: state и PKCE-verifier живут 10 минут между /start и /callback.
 * httpOnly и SameSite=Lax: колбэк — переход верхнего уровня с id.vk.com, Lax-cookie в нём приходит.
 */
export const VK_FLOW_COOKIE = 'wmn-vk-oauth'
export const VK_FLOW_TTL_SEC = 600
export const VK_FLOW_PATH = '/api/auth/vk'

export type VkFlowState = { state: string; verifier: string; next: string }

export function encodeVkFlow(v: VkFlowState): string {
  return Buffer.from(JSON.stringify(v)).toString('base64url')
}

export function decodeVkFlow(raw: string | undefined | null): VkFlowState | null {
  if (!raw) return null
  try {
    const v = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as Partial<VkFlowState>
    if (typeof v.state !== 'string' || typeof v.verifier !== 'string' || typeof v.next !== 'string') return null
    return { state: v.state, verifier: v.verifier, next: v.next }
  } catch {
    return null
  }
}

export function statesMatch(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function vkFlowCookie(value: string, maxAge: number): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${VK_FLOW_COOKIE}=${value}; Path=${VK_FLOW_PATH}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`
}

export function readCookie(headers: Headers, name: string): string | null {
  const raw = headers.get('cookie')
  if (!raw) return null
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k === name) return rest.join('=')
  }
  return null
}
