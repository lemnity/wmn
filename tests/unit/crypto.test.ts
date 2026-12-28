import { randomBytes } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import { decryptText, encryptText } from '@/lib/crypto'

const key = randomBytes(32)
const ORIGINAL_ENV = process.env.DIARY_ENCRYPTION_KEY

afterEach(() => {
  if (ORIGINAL_ENV === undefined) delete process.env.DIARY_ENCRYPTION_KEY
  else process.env.DIARY_ENCRYPTION_KEY = ORIGINAL_ENV
})

// меняем первый символ: в последнем символе base64 часть битов — заполнитель и игнорируется
const flipFirstChar = (s: string) => (s.startsWith('A') ? 'B' : 'A') + s.slice(1)

describe('encryptText / decryptText', () => {
  it('round-trip с кириллицей и эмодзи', () => {
    const plain = 'Сегодня малыш толкнулся 👶💕 — впервые!'
    const payload = encryptText(plain, key)
    expect(payload).toMatch(/^v1\.[\w-]+\.[\w-]+\.[\w-]*$/)
    expect(payload).not.toContain('малыш')
    expect(decryptText(payload, key)).toBe(plain)
  })

  it('пустая строка шифруется и расшифровывается', () => {
    expect(decryptText(encryptText('', key), key)).toBe('')
  })

  it('разные IV на один и тот же текст', () => {
    const a = encryptText('одинаковый текст', key)
    const b = encryptText('одинаковый текст', key)
    expect(a).not.toBe(b)
    expect(a.split('.')[1]).not.toBe(b.split('.')[1])
  })

  it('неверный ключ — ошибка', () => {
    const payload = encryptText('секрет', key)
    expect(() => decryptText(payload, randomBytes(32))).toThrow()
  })

  it('повреждённый тег — ошибка', () => {
    const [v, iv, tag, ct] = encryptText('секрет', key).split('.')
    expect(() => decryptText([v, iv, flipFirstChar(tag!), ct].join('.'), key)).toThrow()
  })

  it('повреждённый шифротекст — ошибка', () => {
    const [v, iv, tag, ct] = encryptText('секрет подлиннее', key).split('.')
    expect(() => decryptText([v, iv, tag, flipFirstChar(ct!)].join('.'), key)).toThrow()
  })

  it('неверный формат — понятная ошибка', () => {
    expect(() => decryptText('просто текст', key)).toThrow(/формат/i)
    expect(() => decryptText('v2.a.b.c', key)).toThrow(/формат/i)
    expect(() => decryptText('v1.a.b', key)).toThrow(/формат/i)
    expect(() => decryptText('v1.AAAA.AAAA.AAAA', key)).toThrow(/формат/i)
  })

  it('ключ неверной длины — ошибка', () => {
    expect(() => encryptText('x', randomBytes(16))).toThrow(/32/)
  })

  it('берёт ключ из DIARY_ENCRYPTION_KEY', () => {
    process.env.DIARY_ENCRYPTION_KEY = key.toString('base64')
    const payload = encryptText('из окружения')
    expect(decryptText(payload)).toBe('из окружения')
    expect(decryptText(payload, key)).toBe('из окружения')
  })

  it('нет ключа в окружении — понятная ошибка', () => {
    delete process.env.DIARY_ENCRYPTION_KEY
    expect(() => encryptText('x')).toThrow(/DIARY_ENCRYPTION_KEY/)
  })

  it('ключ в окружении не 32 байта — понятная ошибка', () => {
    process.env.DIARY_ENCRYPTION_KEY = randomBytes(24).toString('base64')
    expect(() => encryptText('x')).toThrow(/DIARY_ENCRYPTION_KEY.*32/)
  })
})
