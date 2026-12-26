import type { Payload } from 'payload'
import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'

import { buildLoginCodeEmail } from '@/email/loginCode'
import {
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MS,
  generateOtp,
  hashOtp,
  isValidEmail,
  normalizeEmail,
  verifyOtp,
} from '@/lib/otp'
import type { LoginCode, User } from '@/payload-types'

import { hashIp } from './ip'
import { checkCodeRateLimit, HOUR_MS } from './rateLimit'
import { findOrCreateUserByEmail } from './users'

/**
 * Вход по одноразовому коду (architecture.md, раздел 5). Сценарии без HTTP — их вызывают
 * маршруты /api/auth/code и /api/auth/verify и интеграционные тесты.
 *
 * Модуль только для сервера.
 */

export type RequestCodeResult =
  | { status: 'sent' }
  | { status: 'invalid_email' }
  | { status: 'rate_limited'; retryAfterSec: number }
  | { status: 'send_failed' }

export type VerifyCodeResult =
  | { status: 'ok'; user: User; created: boolean }
  | { status: 'invalid'; attemptsLeft: number }
  | { status: 'expired' }
  | { status: 'too_many_attempts' }
  | { status: 'invalid_input' }

function secretOf(payload: Payload): string {
  if (!payload.secret) throw new Error('PAYLOAD_SECRET не задан')
  return payload.secret
}

function drizzle(payload: Payload) {
  return (payload.db as unknown as PostgresAdapter).drizzle
}

export async function requestLoginCode(
  payload: Payload,
  input: { email: unknown; ip: string; now?: Date },
): Promise<RequestCodeResult> {
  if (typeof input.email !== 'string' || !isValidEmail(input.email)) return { status: 'invalid_email' }
  const email = normalizeEmail(input.email)
  const now = input.now ?? new Date()
  const secret = secretOf(payload)
  const ipHash = hashIp(input.ip, secret)

  // Письма за последний час — и на этот email, и с этого IP. Сами коды и есть журнал отправок.
  const { docs: recent } = await payload.find({
    collection: 'login-codes',
    where: {
      and: [
        { createdAt: { greater_than: new Date(now.getTime() - HOUR_MS).toISOString() } },
        { or: [{ email: { equals: email } }, { ipHash: { equals: ipHash } }] },
      ],
    },
    limit: 50,
    depth: 0,
    pagination: false,
    overrideAccess: true,
    select: { email: true, ipHash: true, createdAt: true },
  })
  const limit = checkCodeRateLimit({
    byEmail: recent.filter((d) => d.email === email).map((d) => new Date(d.createdAt)),
    byIp: recent.filter((d) => d.ipHash === ipHash).map((d) => new Date(d.createdAt)),
    now,
  })
  if (!limit.allowed) return { status: 'rate_limited', retryAfterSec: limit.retryAfterSec }

  // Код отправляем независимо от того, есть ли аккаунт: ответ не должен это раскрывать.
  const code = generateOtp()
  const record = await payload.create({
    collection: 'login-codes',
    overrideAccess: true,
    data: {
      email,
      codeHash: hashOtp(code, email, secret),
      expiresAt: new Date(now.getTime() + OTP_TTL_MS).toISOString(),
      attempts: 0,
      ipHash,
    },
  })

  const mail = buildLoginCodeEmail(code)
  try {
    await payload.sendEmail({ to: email, subject: mail.subject, text: mail.text, html: mail.html })
  } catch (err) {
    // В лог — только id записи, без адреса (rules.md 2.9). Запись остаётся и считается в лимите.
    payload.logger.error({ msg: 'login code email failed', loginCodeId: record.id, err })
    return { status: 'send_failed' }
  }
  return { status: 'sent' }
}

async function latestActiveCode(payload: Payload, email: string): Promise<LoginCode | null> {
  const { docs } = await payload.find({
    collection: 'login-codes',
    where: { and: [{ email: { equals: email } }, { usedAt: { exists: false } }] },
    sort: '-createdAt',
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

/** Атомарно +1 к попыткам: параллельные запросы не получат лишних попыток. */
async function incrementAttempts(payload: Payload, id: number): Promise<number> {
  const res = await drizzle(payload).execute(
    sql`update login_codes set attempts = attempts + 1, updated_at = now() where id = ${id} returning attempts`,
  )
  const row = (res as unknown as { rows: { attempts: string | number }[] }).rows[0]
  return row ? Number(row.attempts) : OTP_MAX_ATTEMPTS
}

/** Атомарно помечает код использованным; false — код уже кто-то использовал (повтор, гонка). */
async function claimCode(payload: Payload, id: number): Promise<boolean> {
  const res = await drizzle(payload).execute(
    sql`update login_codes set used_at = now(), updated_at = now()
        where id = ${id} and used_at is null and attempts < ${OTP_MAX_ATTEMPTS} returning id`,
  )
  return (res as unknown as { rows: unknown[] }).rows.length === 1
}

export async function verifyLoginCode(
  payload: Payload,
  input: { email: unknown; code: unknown; now?: Date },
): Promise<VerifyCodeResult> {
  if (typeof input.email !== 'string' || typeof input.code !== 'string' || !isValidEmail(input.email)) {
    return { status: 'invalid_input' }
  }
  const email = normalizeEmail(input.email)
  const code = input.code.replace(/\s+/g, '')
  if (!/^\d{6}$/.test(code)) return { status: 'invalid_input' }

  const record = await latestActiveCode(payload, email)
  // Нет действующего кода (не запрашивали, уже использован) — для человека это «код устарел».
  if (!record) return { status: 'expired' }

  const result = verifyOtp({
    code,
    email,
    secret: secretOf(payload),
    codeHash: record.codeHash,
    expiresAt: new Date(record.expiresAt),
    attempts: Number(record.attempts ?? 0),
    now: input.now ?? new Date(),
  })

  if (result === 'expired') return { status: 'expired' }
  if (result === 'too_many_attempts') return { status: 'too_many_attempts' }
  if (result === 'invalid') {
    const attempts = await incrementAttempts(payload, record.id)
    const attemptsLeft = Math.max(0, OTP_MAX_ATTEMPTS - attempts)
    return attemptsLeft === 0 ? { status: 'too_many_attempts' } : { status: 'invalid', attemptsLeft }
  }

  if (!(await claimCode(payload, record.id))) return { status: 'expired' }
  const { user, created } = await findOrCreateUserByEmail(payload, email)
  return { status: 'ok', user, created }
}
