import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'

export const OTP_LENGTH = 6
export const OTP_TTL_MS = 10 * 60 * 1000
export const OTP_MAX_ATTEMPTS = 5

export type OtpVerifyResult = 'ok' | 'expired' | 'too_many_attempts' | 'invalid'

const MAX_EMAIL_LENGTH = 254
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email)
  return normalized.length <= MAX_EMAIL_LENGTH && EMAIL_RE.test(normalized)
}

export function generateOtp(): string {
  return randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, '0')
}

export function hashOtp(code: string, email: string, secret: string): string {
  return createHmac('sha256', secret).update(`${normalizeEmail(email)}:${code}`).digest('hex')
}

/**
 * attempts — число уже сделанных неудачных попыток; увеличивать его при 'invalid' — задача вызывающего.
 */
export function verifyOtp(input: {
  code: string
  email: string
  secret: string
  codeHash: string
  expiresAt: Date
  attempts: number
  now: Date
}): OtpVerifyResult {
  if (input.now.getTime() >= input.expiresAt.getTime()) return 'expired'
  if (input.attempts >= OTP_MAX_ATTEMPTS) return 'too_many_attempts'

  const code = input.code.trim()
  const expected = Buffer.from(input.codeHash, 'hex')
  const actual = Buffer.from(hashOtp(code, input.email, input.secret), 'hex')
  // timingSafeEqual требует одинаковой длины; хэш фиксированной длины, так что сравнение длины ничего не раскрывает
  if (expected.length !== actual.length) return 'invalid'
  const matches = timingSafeEqual(expected, actual)
  return matches && /^\d+$/.test(code) && code.length === OTP_LENGTH ? 'ok' : 'invalid'
}
