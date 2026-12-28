import { isValidEmail, normalizeEmail } from '@/lib/otp'

/**
 * VK ID: OAuth 2.1 + PKCE (https://id.vk.com/about/business/go/docs/ru/vkid/latest/vk-id/connection/api-description).
 * Здесь — построение адресов и разбор ответов; сетевые вызовы принимают fetch снаружи, чтобы их можно было
 * проверить моком (реальный VK из тестов недоступен).
 */
export const VK_AUTHORIZE_URL = 'https://id.vk.com/authorize'
export const VK_TOKEN_URL = 'https://id.vk.com/oauth2/auth'
export const VK_USER_INFO_URL = 'https://id.vk.com/oauth2/user_info'
export const VK_SCOPE = 'email'

export type VkConfig = { clientId: string; redirectUri: string }

/** null — VK ID не настроен: кнопка скрыта, маршруты отвечают 404. */
export function getVkConfig(env: Record<string, string | undefined> = process.env): VkConfig | null {
  const clientId = env.VK_CLIENT_ID?.trim()
  const redirectUri = env.VK_REDIRECT_URI?.trim()
  if (!clientId || !redirectUri) return null
  return { clientId, redirectUri }
}

export function buildVkAuthorizeUrl(config: VkConfig, args: { state: string; codeChallenge: string }): string {
  const url = new URL(VK_AUTHORIZE_URL)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', config.clientId)
  url.searchParams.set('redirect_uri', config.redirectUri)
  url.searchParams.set('state', args.state)
  url.searchParams.set('code_challenge', args.codeChallenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('scope', VK_SCOPE)
  return url.toString()
}

export type VkProfile = {
  vkId: string
  /** Нормализованный email или null, если VK его не отдал (пользователь не разрешил или не указан). */
  email: string | null
  firstName: string | null
}

export class VkAuthError extends Error {
  constructor(public readonly step: 'token' | 'user_info', message: string) {
    super(message)
    this.name = 'VkAuthError'
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

function str(v: unknown): string | null {
  if (typeof v === 'string' && v.trim()) return v.trim()
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  return null
}

/** Обмен кода на токен и получение профиля. Бросает VkAuthError при любом неожиданном ответе. */
export async function fetchVkProfile(
  config: VkConfig,
  args: { code: string; codeVerifier: string; deviceId: string; state: string },
  fetchImpl: FetchLike = fetch,
): Promise<VkProfile> {
  const tokenRes = await fetchImpl(VK_TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: args.code,
      code_verifier: args.codeVerifier,
      client_id: config.clientId,
      device_id: args.deviceId,
      redirect_uri: config.redirectUri,
      state: args.state,
    }).toString(),
  })
  const token = (await tokenRes.json().catch(() => null)) as Record<string, unknown> | null
  const accessToken = str(token?.access_token)
  if (!tokenRes.ok || !token || token.error || !accessToken) {
    throw new VkAuthError('token', 'VK ID не выдал токен')
  }
  if (token.state !== undefined && token.state !== args.state) {
    throw new VkAuthError('token', 'state в ответе VK ID не совпал')
  }

  const infoRes = await fetchImpl(VK_USER_INFO_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.clientId, access_token: accessToken }).toString(),
  })
  const info = (await infoRes.json().catch(() => null)) as { user?: Record<string, unknown>; error?: unknown } | null
  const user = info?.user
  const vkId = str(user?.user_id) ?? str(token.user_id)
  if (!infoRes.ok || !info || info.error || !user || !vkId) {
    throw new VkAuthError('user_info', 'VK ID не отдал профиль')
  }
  const rawEmail = str(user.email)
  return {
    vkId,
    email: rawEmail && isValidEmail(rawEmail) ? normalizeEmail(rawEmail) : null,
    firstName: str(user.first_name),
  }
}

/**
 * Payload требует email у каждого пользователя. Если VK его не отдал, ставим служебный адрес
 * в зарезервированной зоне .invalid (RFC 2606): на него ничего не уйдёт, а по суффиксу видно,
 * что настоящий email нужно спросить позже.
 */
export const VK_PLACEHOLDER_DOMAIN = 'vk.invalid'

export function vkPlaceholderEmail(vkId: string): string {
  return `vk-${vkId.replace(/[^0-9a-zA-Z_-]/g, '')}@${VK_PLACEHOLDER_DOMAIN}`
}

export function needsRealEmail(email: string | null | undefined): boolean {
  return !email || normalizeEmail(email).endsWith(`@${VK_PLACEHOLDER_DOMAIN}`)
}
