import { describe, expect, it, vi } from 'vitest'

import { hashIp, clientIp } from '@/lib/auth/ip'
import { codeChallengeS256, generateCodeVerifier, generateState } from '@/lib/auth/pkce'
import { checkCodeRateLimit, HOUR_MS, MINUTE_MS } from '@/lib/auth/rateLimit'
import { safeNext } from '@/lib/auth/safeNext'
import {
  buildVkAuthorizeUrl,
  fetchVkProfile,
  getVkConfig,
  needsRealEmail,
  VK_TOKEN_URL,
  VK_USER_INFO_URL,
  VkAuthError,
  vkPlaceholderEmail,
} from '@/lib/auth/vkId'

describe('safeNext — защита от open redirect', () => {
  it.each([
    ['/kabinet', '/kabinet'],
    ['/roddoma/roddom-1?tab=info#x', '/roddoma/roddom-1?tab=info#x'],
    ['/', '/'],
  ])('пропускает относительный путь %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected)
  })

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\tevil',
    '\\\\evil.example',
    'javascript:alert(1)',
    'kabinet',
    '',
    '   ',
    `/${'a'.repeat(600)}`,
  ])('отклоняет %j', (input) => {
    expect(safeNext(input)).toBe('/')
  })

  it('не строка → значение по умолчанию', () => {
    expect(safeNext(undefined)).toBe('/')
    expect(safeNext(['/kabinet'])).toBe('/')
    expect(safeNext(null, '/kabinet')).toBe('/kabinet')
  })
})

describe('checkCodeRateLimit', () => {
  const now = new Date('2026-12-26T10:00:00Z')
  const ago = (ms: number) => new Date(now.getTime() - ms)

  it('первое письмо можно', () => {
    expect(checkCodeRateLimit({ byEmail: [], byIp: [], now })).toEqual({ allowed: true })
  })

  it('не чаще раза в минуту на email', () => {
    const r = checkCodeRateLimit({ byEmail: [ago(20_000)], byIp: [], now })
    expect(r).toEqual({ allowed: false, retryAfterSec: 40 })
  })

  it('не чаще раза в минуту на IP', () => {
    const r = checkCodeRateLimit({ byEmail: [], byIp: [ago(59_000)], now })
    expect(r).toEqual({ allowed: false, retryAfterSec: 1 })
  })

  it('через минуту снова можно', () => {
    expect(checkCodeRateLimit({ byEmail: [ago(MINUTE_MS)], byIp: [], now })).toEqual({ allowed: true })
  })

  it('не больше 5 в час', () => {
    const sent = [ago(50 * MINUTE_MS), ago(40 * MINUTE_MS), ago(30 * MINUTE_MS), ago(20 * MINUTE_MS), ago(10 * MINUTE_MS)]
    const r = checkCodeRateLimit({ byEmail: sent, byIp: [], now })
    expect(r).toEqual({ allowed: false, retryAfterSec: 10 * 60 })
  })

  it('письма старше часа не считаются', () => {
    const sent = Array.from({ length: 10 }, (_, i) => ago(HOUR_MS + i * 1000))
    expect(checkCodeRateLimit({ byEmail: sent, byIp: sent, now })).toEqual({ allowed: true })
  })

  it('берёт большее ожидание из двух ограничений', () => {
    const r = checkCodeRateLimit({ byEmail: [ago(30_000)], byIp: Array.from({ length: 5 }, () => ago(5 * MINUTE_MS)), now })
    expect(r).toEqual({ allowed: false, retryAfterSec: 55 * 60 })
  })
})

describe('IP', () => {
  it('хэш стабилен и не содержит адрес', () => {
    const h = hashIp('203.0.113.7', 's')
    expect(h).toBe(hashIp(' 203.0.113.7 ', 's'))
    expect(h).not.toContain('203')
    expect(h).not.toBe(hashIp('203.0.113.7', 'other'))
  })

  it('берёт первый адрес X-Forwarded-For, затем X-Real-IP', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))).toBe('203.0.113.7')
    expect(clientIp(new Headers({ 'x-real-ip': '198.51.100.2' }))).toBe('198.51.100.2')
    expect(clientIp(new Headers())).toBe('unknown')
  })
})

describe('PKCE', () => {
  it('verifier по RFC 7636 и challenge S256', () => {
    const v = generateCodeVerifier()
    expect(v).toMatch(/^[A-Za-z0-9_-]{43,128}$/)
    // Пример из RFC 7636, приложение B
    expect(codeChallengeS256('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    )
    expect(generateState()).not.toBe(generateState())
  })
})

describe('VK ID', () => {
  const config = { clientId: '123', redirectUri: 'http://localhost:3000/api/auth/vk/callback' }

  it('без env VK не настроен', () => {
    expect(getVkConfig({})).toBeNull()
    expect(getVkConfig({ VK_CLIENT_ID: '123', VK_REDIRECT_URI: '' })).toBeNull()
    expect(getVkConfig({ VK_CLIENT_ID: '123', VK_REDIRECT_URI: config.redirectUri })).toEqual(config)
  })

  it('адрес авторизации содержит PKCE и state', () => {
    const url = new URL(buildVkAuthorizeUrl(config, { state: 'st', codeChallenge: 'ch' }))
    expect(url.origin + url.pathname).toBe('https://id.vk.com/authorize')
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      response_type: 'code',
      client_id: '123',
      redirect_uri: config.redirectUri,
      state: 'st',
      code_challenge: 'ch',
      code_challenge_method: 'S256',
      scope: 'email',
    })
  })

  function mockFetch(token: unknown, info: unknown, status = 200) {
    return vi.fn(async (url: string, init?: RequestInit) => {
      const body = url === VK_TOKEN_URL ? token : url === VK_USER_INFO_URL ? info : null
      void init
      return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
    })
  }

  const args = { code: 'c', codeVerifier: 'v', deviceId: 'd', state: 'st' }

  it('обменивает код с verifier и device_id, отдаёт профиль с email', async () => {
    const f = mockFetch(
      { access_token: 'at', user_id: 42, state: 'st' },
      { user: { user_id: '42', first_name: 'Анна', email: ' Anna@Example.Local ' } },
    )
    const profile = await fetchVkProfile(config, args, f)
    expect(profile).toEqual({ vkId: '42', email: 'anna@example.local', firstName: 'Анна' })
    const tokenBody = new URLSearchParams(String(f.mock.calls[0][1]?.body))
    expect(tokenBody.get('grant_type')).toBe('authorization_code')
    expect(tokenBody.get('code_verifier')).toBe('v')
    expect(tokenBody.get('device_id')).toBe('d')
    expect(new URLSearchParams(String(f.mock.calls[1][1]?.body)).get('access_token')).toBe('at')
  })

  it('без email — email null', async () => {
    const f = mockFetch({ access_token: 'at', user_id: 7 }, { user: { user_id: 7 } })
    expect((await fetchVkProfile(config, args, f)).email).toBeNull()
  })

  it('ошибка токена и подмена state → VkAuthError', async () => {
    await expect(fetchVkProfile(config, args, mockFetch({ error: 'invalid_grant' }, null, 400))).rejects.toBeInstanceOf(
      VkAuthError,
    )
    await expect(
      fetchVkProfile(config, args, mockFetch({ access_token: 'at', state: 'other' }, { user: { user_id: 1 } })),
    ).rejects.toBeInstanceOf(VkAuthError)
    await expect(fetchVkProfile(config, args, mockFetch({ access_token: 'at' }, { error: 'x' }))).rejects.toBeInstanceOf(
      VkAuthError,
    )
  })

  it('служебный email для VK без почты', () => {
    expect(vkPlaceholderEmail('42')).toBe('vk-42@vk.invalid')
    expect(needsRealEmail('vk-42@vk.invalid')).toBe(true)
    expect(needsRealEmail('anna@example.local')).toBe(false)
  })
})

describe('письмо с кодом', async () => {
  const { buildLoginCodeEmail } = await import('@/email/loginCode')

  it('нейтральная тема и код в тексте и HTML', () => {
    const mail = buildLoginCodeEmail('123456')
    expect(mail.subject).toBe('Код для входа: 123456')
    expect(mail.text).toContain('123456')
    expect(mail.html).toContain('123456')
  })

  it('нет слов о беременности, родах и роддоме (rules.md 2.6)', () => {
    const mail = buildLoginCodeEmail('123456')
    const all = `${mail.subject}\n${mail.text}\n${mail.html}`.toLowerCase()
    for (const word of ['беремен', 'роды', 'родах', 'родов', 'роддом', 'малыш', 'срок']) {
      expect(all).not.toContain(word)
    }
  })
})
