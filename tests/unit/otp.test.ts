import { describe, expect, it } from 'vitest'
import {
  OTP_LENGTH,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MS,
  generateOtp,
  hashOtp,
  isValidEmail,
  normalizeEmail,
  verifyOtp,
} from '@/lib/otp'

const SECRET = 'test-secret'

describe('константы', () => {
  it('значения по контракту', () => {
    expect(OTP_LENGTH).toBe(6)
    expect(OTP_TTL_MS).toBe(600_000)
    expect(OTP_MAX_ATTEMPTS).toBe(5)
  })
})

describe('generateOtp', () => {
  it('всегда 6 цифр', () => {
    for (let i = 0; i < 500; i++) expect(generateOtp()).toMatch(/^\d{6}$/)
  })

  it('коды различаются', () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateOtp()))
    expect(codes.size).toBeGreaterThan(40)
  })
})

describe('normalizeEmail / isValidEmail', () => {
  it('нормализует пробелы и регистр', () => {
    expect(normalizeEmail('  Anna@Mail.RU ')).toBe('anna@mail.ru')
  })

  it('валидирует адреса', () => {
    expect(isValidEmail('anna@mail.ru')).toBe(true)
    expect(isValidEmail('  Anna.Ivanova+wmn@mail.ru ')).toBe(true)
    expect(isValidEmail('')).toBe(false)
    expect(isValidEmail('anna')).toBe(false)
    expect(isValidEmail('anna@mail')).toBe(false)
    expect(isValidEmail('an na@mail.ru')).toBe(false)
    expect(isValidEmail('anna@@mail.ru')).toBe(false)
    expect(isValidEmail(`${'a'.repeat(250)}@mail.ru`)).toBe(false)
  })
})

describe('hashOtp', () => {
  it('hex SHA-256, детерминирован и не зависит от регистра email', () => {
    const h = hashOtp('012345', 'anna@mail.ru', SECRET)
    expect(h).toMatch(/^[0-9a-f]{64}$/)
    expect(hashOtp('012345', ' ANNA@mail.ru ', SECRET)).toBe(h)
  })

  it('зависит от кода, email и секрета', () => {
    const h = hashOtp('012345', 'anna@mail.ru', SECRET)
    expect(hashOtp('012346', 'anna@mail.ru', SECRET)).not.toBe(h)
    expect(hashOtp('012345', 'olga@mail.ru', SECRET)).not.toBe(h)
    expect(hashOtp('012345', 'anna@mail.ru', 'other')).not.toBe(h)
  })
})

describe('verifyOtp', () => {
  const now = new Date('2027-01-01T12:00:00Z')
  const email = 'anna@mail.ru'
  const code = '004213'
  const base = {
    code,
    email,
    secret: SECRET,
    codeHash: hashOtp(code, email, SECRET),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    attempts: 0,
    now,
  }

  it('верный код — ok (email в другом регистре)', () => {
    expect(verifyOtp(base)).toBe('ok')
    expect(verifyOtp({ ...base, email: ' Anna@Mail.ru' })).toBe('ok')
    expect(verifyOtp({ ...base, code: ' 004213 ' })).toBe('ok')
  })

  it('неверный код — invalid', () => {
    expect(verifyOtp({ ...base, code: '004214' })).toBe('invalid')
    expect(verifyOtp({ ...base, code: '' })).toBe('invalid')
    expect(verifyOtp({ ...base, code: 'abcdef' })).toBe('invalid')
  })

  it('повреждённый хэш не роняет проверку', () => {
    expect(verifyOtp({ ...base, codeHash: 'abc' })).toBe('invalid')
    expect(verifyOtp({ ...base, codeHash: '' })).toBe('invalid')
  })

  it('истёкший код — expired (граница включительно)', () => {
    expect(verifyOtp({ ...base, now: base.expiresAt })).toBe('expired')
    expect(verifyOtp({ ...base, now: new Date(base.expiresAt.getTime() - 1) })).toBe('ok')
  })

  it('исчерпаны попытки — too_many_attempts даже с верным кодом', () => {
    expect(verifyOtp({ ...base, attempts: OTP_MAX_ATTEMPTS })).toBe('too_many_attempts')
    expect(verifyOtp({ ...base, attempts: OTP_MAX_ATTEMPTS - 1 })).toBe('ok')
  })
})
