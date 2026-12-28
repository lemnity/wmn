// @vitest-environment node
// jose (подпись JWT) не принимает Uint8Array из jsdom: другой realm. Сессии проверяем в node-окружении.
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { POST as codeRoute } from '@/app/api/auth/code/route'
import { POST as logoutRoute } from '@/app/api/auth/logout/route'
import { POST as verifyRoute } from '@/app/api/auth/verify/route'
import { afterLoginPath, hasConsent } from '@/lib/auth/consents'
import { CONSENT_VERSION } from '@/lib/auth/consentVersion'
import { deleteAccount } from '@/lib/auth/deleteAccount'
import { requestLoginCode, verifyLoginCode } from '@/lib/auth/loginCode'
import { safeNext } from '@/lib/auth/safeNext'
import { issueSession, revokeCurrentSession } from '@/lib/auth/session'
import { findOrCreateUserByVk } from '@/lib/auth/users'
import { vkPlaceholderEmail } from '@/lib/auth/vkId'
import { OTP_MAX_ATTEMPTS } from '@/lib/otp'

// Вход по коду на живой БД и Mailpit (docker compose up -d): письмо, verify, попытки,
// одноразовость, rate-limit, open redirect, выдача сессии Payload и удаление аккаунта.

const MAILPIT = process.env.MAILPIT_URL || 'http://localhost:8025'
const stamp = Date.now()
let seq = 0
let payload: Payload

/** Уникальные email и IP на каждый тест: иначе тесты упираются в rate-limit друг друга. */
function fresh() {
  seq += 1
  return {
    email: `auth-${stamp}-${seq}@example.local`,
    ip: `203.0.113.${(stamp + seq) % 250}-${stamp}-${seq}`,
  }
}

const usedEmails: string[] = []

async function codeFromMailpit(
  email: string,
): Promise<{ code: string; subject: string; text: string }> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)
    const data = (await res.json()) as { messages: { ID: string; Subject: string }[] }
    const msg = data.messages?.[0]
    if (msg) {
      const full = (await (await fetch(`${MAILPIT}/api/v1/message/${msg.ID}`)).json()) as {
        Text: string
      }
      const code = /(\d{6})/.exec(msg.Subject)?.[1]
      if (!code) throw new Error(`в теме нет кода: ${msg.Subject}`)
      return { code, subject: msg.Subject, text: full.Text }
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`письмо для ${email} не пришло в Mailpit`)
}

async function sendAndRead(): Promise<{ email: string; ip: string; code: string }> {
  const { email, ip } = fresh()
  usedEmails.push(email)
  const r = await requestLoginCode(payload, { email, ip })
  expect(r).toEqual({ status: 'sent' })
  const { code } = await codeFromMailpit(email)
  return { email, ip, code }
}

function jsonRequest(url: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://localhost:3000${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

function cookieHeader(setCookie: string): string {
  return setCookie.split(';')[0]
}

describe('вход по коду', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    for (const email of usedEmails) {
      await payload.delete({
        collection: 'login-codes',
        where: { email: { equals: email } },
        overrideAccess: true,
      })
      const { docs } = await payload.find({
        collection: 'users',
        where: { email: { equals: email } },
        overrideAccess: true,
      })
      for (const u of docs) await deleteAccount(payload, u.id)
    }
  })

  it('код уходит письмом с нейтральной темой, в БД — только хэши', async () => {
    const { email, ip } = fresh()
    usedEmails.push(email)
    expect(await requestLoginCode(payload, { email: `  ${email.toUpperCase()} `, ip })).toEqual({
      status: 'sent',
    })

    const mail = await codeFromMailpit(email)
    expect(mail.subject).toBe(`Код для входа: ${mail.code}`)
    expect(mail.text).toContain(mail.code)
    expect(`${mail.subject} ${mail.text}`.toLowerCase()).not.toMatch(/беремен|роды|роддом/)

    const { docs } = await payload.find({
      collection: 'login-codes',
      where: { email: { equals: email } },
      overrideAccess: true,
    })
    expect(docs).toHaveLength(1)
    expect(docs[0].codeHash).not.toContain(mail.code)
    expect(docs[0].codeHash).toMatch(/^[0-9a-f]{64}$/)
    expect(docs[0].ipHash).toMatch(/^[0-9a-f]{64}$/)
    expect(docs[0].ipHash).not.toContain('203.0.113')
    expect(Number(docs[0].attempts)).toBe(0)
  })

  it('неверный email — отказ без отправки', async () => {
    expect(await requestLoginCode(payload, { email: 'not-an-email', ip: '1' })).toEqual({
      status: 'invalid_email',
    })
    expect(await requestLoginCode(payload, { email: 42, ip: '1' })).toEqual({
      status: 'invalid_email',
    })
  })

  it('verify ok: создаёт пользователя с ролью user и выдаёт рабочую сессию Payload', async () => {
    const { email, code } = await sendAndRead()
    const result = await verifyLoginCode(payload, { email, code })
    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.created).toBe(true)
    expect(result.user.role).toBe('user')
    expect(result.user.email).toBe(email)

    const { cookie } = await issueSession(payload, result.user.id)
    expect(cookie).toMatch(/^payload-token=/)
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/SameSite=Lax/)

    const { user } = await payload.auth({ headers: new Headers({ cookie: cookieHeader(cookie) }) })
    expect(user?.id).toBe(result.user.id)
    expect(user?.collection).toBe('users')
  })

  it('повторное использование кода не проходит', async () => {
    const { email, code } = await sendAndRead()
    expect((await verifyLoginCode(payload, { email, code })).status).toBe('ok')
    expect(await verifyLoginCode(payload, { email, code })).toEqual({ status: 'expired' })
  })

  it(`неверный код ×${OTP_MAX_ATTEMPTS} → too_many_attempts, после этого не проходит и верный`, async () => {
    const { email, code } = await sendAndRead()
    const wrong = code === '000000' ? '111111' : '000000'
    const results = []
    for (let i = 0; i < OTP_MAX_ATTEMPTS; i++)
      results.push(await verifyLoginCode(payload, { email, code: wrong }))
    expect(results.slice(0, -1)).toEqual([
      { status: 'invalid', attemptsLeft: 4 },
      { status: 'invalid', attemptsLeft: 3 },
      { status: 'invalid', attemptsLeft: 2 },
      { status: 'invalid', attemptsLeft: 1 },
    ])
    expect(results.at(-1)).toEqual({ status: 'too_many_attempts' })
    expect(await verifyLoginCode(payload, { email, code })).toEqual({ status: 'too_many_attempts' })
  })

  it('мусор вместо кода — invalid_input, попытка не тратится', async () => {
    const { email, code } = await sendAndRead()
    expect(await verifyLoginCode(payload, { email, code: 'abc' })).toEqual({
      status: 'invalid_input',
    })
    expect((await verifyLoginCode(payload, { email, code })).status).toBe('ok')
  })

  it('rate-limit: не чаще раза в минуту на email и на IP', async () => {
    const { email, ip } = await sendAndRead()
    const again = await requestLoginCode(payload, { email, ip: `${ip}-other` })
    expect(again.status).toBe('rate_limited')
    if (again.status === 'rate_limited') expect(again.retryAfterSec).toBeGreaterThan(50)

    const other = fresh()
    usedEmails.push(other.email)
    expect((await requestLoginCode(payload, { email: other.email, ip })).status).toBe(
      'rate_limited',
    )
  })

  it('rate-limit: не больше 5 в час на email', async () => {
    const { email } = fresh()
    usedEmails.push(email)
    // Пять писем «за последний час», но старше минуты: подставляем createdAt напрямую.
    for (let i = 0; i < 5; i++) {
      const doc = await payload.create({
        collection: 'login-codes',
        overrideAccess: true,
        data: { email, codeHash: 'x'.repeat(64), expiresAt: new Date().toISOString(), attempts: 0 },
      })
      await payload.db.updateOne({
        collection: 'login-codes',
        id: doc.id,
        data: { createdAt: new Date(Date.now() - (10 + i) * 60_000).toISOString() },
      })
    }
    const r = await requestLoginCode(payload, { email, ip: `hour-${stamp}` })
    expect(r.status).toBe('rate_limited')
    if (r.status === 'rate_limited') expect(r.retryAfterSec).toBeGreaterThan(40 * 60)
  })

  it('open redirect в next отклоняется', async () => {
    expect(safeNext('https://evil.example/phish')).toBe('/')
    expect(safeNext('//evil.example')).toBe('/')
    expect(afterLoginPath(true, safeNext('//evil.example'))).toBe('/')
    expect(afterLoginPath(false, safeNext('/kabinet'))).toBe('/soglasiya?next=%2Fkabinet')
  })
})

describe('маршруты /api/auth/*', () => {
  it('code → письмо → verify: cookie сессии, next без open redirect, согласия', async () => {
    const { email, ip } = fresh()
    usedEmails.push(email)

    const codeRes = await codeRoute(
      jsonRequest('/api/auth/code', { email }, { 'x-forwarded-for': ip }),
    )
    expect(codeRes.status).toBe(200)
    expect(await codeRes.json()).toEqual({ ok: true, resendAfterSec: 60 })

    // Второй запрос сразу — 429 с Retry-After
    const limited = await codeRoute(
      jsonRequest('/api/auth/code', { email }, { 'x-forwarded-for': ip }),
    )
    expect(limited.status).toBe(429)
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0)

    // Чужой Origin — 403
    const foreign = await codeRoute(
      jsonRequest(
        '/api/auth/code',
        { email },
        { origin: 'https://evil.example', host: 'localhost:3000' },
      ),
    )
    expect(foreign.status).toBe(403)

    const { code } = await codeFromMailpit(email)

    const bad = await verifyRoute(
      jsonRequest('/api/auth/verify', { email, code: code === '000000' ? '111111' : '000000' }),
    )
    expect(bad.status).toBe(400)
    expect(await bad.json()).toEqual({ error: 'invalid', attemptsLeft: 4 })

    const ok = await verifyRoute(
      jsonRequest('/api/auth/verify', { email, code, next: 'https://evil.example' }),
    )
    expect(ok.status).toBe(200)
    // Новая пользовательница без согласий → сначала согласия; чужой адрес отброшен
    expect(await ok.json()).toEqual({ next: '/soglasiya' })
    const setCookie = ok.headers.get('set-cookie') ?? ''
    expect(setCookie).toMatch(/^payload-token=/)
    expect(setCookie).toMatch(/HttpOnly/i)

    const { user } = await payload.auth({
      headers: new Headers({ cookie: cookieHeader(setCookie) }),
    })
    expect(user?.email).toBe(email)
    if (!user) return

    // С согласием на ПДн следующий вход ведёт в next
    await payload.create({
      collection: 'consents',
      overrideAccess: true,
      data: { user: user.id, type: 'pd', version: CONSENT_VERSION },
    })
    expect(await hasConsent(payload, user.id, 'pd')).toBe(true)
    expect(await hasConsent(payload, user.id, 'health')).toBe(false)
    expect(afterLoginPath(true, safeNext('/kabinet'))).toBe('/kabinet')

    // Выход: cookie снята, токен больше не принимается
    const out = await logoutRoute(
      new Request('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        headers: { cookie: cookieHeader(setCookie), accept: 'application/json' },
      }),
    )
    expect(out.status).toBe(200)
    expect(out.headers.get('set-cookie')).toMatch(/payload-token=;.*Expires=/i)
    const after = await payload.auth({ headers: new Headers({ cookie: cookieHeader(setCookie) }) })
    expect(after.user).toBeNull()
  })
})

describe('сессия и VK ID', () => {
  it('revokeCurrentSession отзывает только текущую сессию', async () => {
    const { email } = fresh()
    usedEmails.push(email)
    const user = await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { email, password: `pw-${stamp}`, role: 'user', stage: 'pregnant' },
    })
    const a = await issueSession(payload, user.id)
    const b = await issueSession(payload, user.id)
    await revokeCurrentSession(payload, new Headers({ cookie: cookieHeader(a.cookie) }))
    expect(
      (await payload.auth({ headers: new Headers({ cookie: cookieHeader(a.cookie) }) })).user,
    ).toBeNull()
    expect(
      (await payload.auth({ headers: new Headers({ cookie: cookieHeader(b.cookie) }) })).user?.id,
    ).toBe(user.id)
  })

  it('VK: связывание по email, повторный вход по vkId, без email — служебный адрес', async () => {
    const { email } = fresh()
    usedEmails.push(email)
    const vkId = `vk${stamp}`
    const existing = await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { email, password: `pw-${stamp}`, role: 'user', stage: 'pregnant' },
    })

    const linked = await findOrCreateUserByVk(payload, { vkId, email, firstName: 'Анна' })
    expect(linked).toMatchObject({ created: false, linked: true })
    expect(linked.user.id).toBe(existing.id)
    expect(linked.user.vkId).toBe(vkId)

    const again = await findOrCreateUserByVk(payload, { vkId, email: null, firstName: null })
    expect(again).toMatchObject({ created: false, linked: false })
    expect(again.user.id).toBe(existing.id)

    const noEmailId = `vk${stamp}x`
    const created = await findOrCreateUserByVk(payload, {
      vkId: noEmailId,
      email: null,
      firstName: 'Мария',
    })
    usedEmails.push(vkPlaceholderEmail(noEmailId))
    expect(created.created).toBe(true)
    expect(created.user.email).toBe(vkPlaceholderEmail(noEmailId))
    expect(created.user.role).toBe('user')
    expect(created.user.name).toBe('Мария')
  })
})

describe('удаление аккаунта', () => {
  it('удаляет личные записи, сессии и самого пользователя', async () => {
    const { email } = fresh()
    const user = await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: {
        email,
        password: `pw-${stamp}`,
        role: 'user',
        stage: 'pregnant',
        dueDate: new Date('2027-06-01T00:00:00Z').toISOString(),
      },
    })
    const id = user.id

    await payload.create({
      collection: 'consents',
      overrideAccess: true,
      data: { user: id, type: 'pd', version: CONSENT_VERSION },
    })
    await payload.create({
      collection: 'consents',
      overrideAccess: true,
      data: { user: id, type: 'health', version: CONSENT_VERSION },
    })
    await payload.create({
      collection: 'diary-entries',
      overrideAccess: false,
      user,
      data: { body: 'Заметка' } as never,
    })
    await payload.create({
      collection: 'listings',
      overrideAccess: false,
      user,
      data: {
        type: 'give',
        category: 'books',
        title: 'Книги',
        body: 'Отдам',
        district: 'centralny',
        contactKind: 'vk',
        contactValue: 'https://vk.com/id1',
      } as never,
    })
    await payload.create({
      collection: 'notification-channels',
      overrideAccess: false,
      user,
      data: { kind: 'email', user: id },
    })
    const { docs: tasks } = await payload.find({
      collection: 'daily-tasks',
      limit: 1,
      overrideAccess: true,
    })
    if (tasks[0]) {
      await payload.create({
        collection: 'task-completions',
        overrideAccess: false,
        user,
        data: { task: tasks[0].id, date: new Date().toISOString() },
      })
    }
    const { cookie } = await issueSession(payload, id)

    await deleteAccount(payload, id)

    const count = async (
      collection: 'consents' | 'diary-entries' | 'notification-channels' | 'task-completions',
      field = 'user',
    ) =>
      (
        await payload.count({
          collection,
          where: { [field]: { equals: id } },
          overrideAccess: true,
        })
      ).totalDocs
    expect(await count('consents')).toBe(0)
    expect(await count('diary-entries')).toBe(0)
    expect(await count('notification-channels')).toBe(0)
    expect(await count('task-completions')).toBe(0)
    expect(
      (
        await payload.count({
          collection: 'listings',
          where: { author: { equals: id } },
          overrideAccess: true,
        })
      ).totalDocs,
    ).toBe(0)
    expect(
      (
        await payload.find({
          collection: 'users',
          where: { id: { equals: id } },
          overrideAccess: true,
        })
      ).totalDocs,
    ).toBe(0)
    // Сессия удалённого аккаунта больше не работает
    expect(
      (await payload.auth({ headers: new Headers({ cookie: cookieHeader(cookie) }) })).user,
    ).toBeNull()
  })
})
