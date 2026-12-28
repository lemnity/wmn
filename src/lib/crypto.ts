import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const VERSION = 'v1'
const KEY_LENGTH = 32
const IV_LENGTH = 12
const TAG_LENGTH = 16
const B64URL = /^[A-Za-z0-9_-]*$/

function resolveKey(key?: Buffer): Buffer {
  if (key) {
    if (key.length !== KEY_LENGTH) {
      throw new Error(`Ключ шифрования должен быть ${KEY_LENGTH} байта, получено: ${key.length}`)
    }
    return key
  }
  const raw = process.env.DIARY_ENCRYPTION_KEY
  if (!raw) {
    throw new Error('Не задан DIARY_ENCRYPTION_KEY (base64 от 32 случайных байт)')
  }
  const decoded = Buffer.from(raw, 'base64')
  if (decoded.length !== KEY_LENGTH) {
    throw new Error(
      `DIARY_ENCRYPTION_KEY должен быть base64 от ${KEY_LENGTH} байт, получено: ${decoded.length}`,
    )
  }
  return decoded
}

/** Формат результата: v1.<iv>.<tag>.<ciphertext>, все части — base64url. */
export function encryptText(plain: string, key?: Buffer): string {
  const k = resolveKey(key)
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, k, iv, { authTagLength: TAG_LENGTH })
  const ciphertext = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [VERSION, iv.toString('base64url'), tag.toString('base64url'), ciphertext.toString('base64url')].join('.')
}

export function decryptText(payload: string, key?: Buffer): string {
  const k = resolveKey(key)
  const parts = payload.split('.')
  if (parts.length !== 4 || parts[0] !== VERSION || !parts.slice(1).every((p) => B64URL.test(p))) {
    throw new Error('Неверный формат зашифрованных данных')
  }
  const iv = Buffer.from(parts[1]!, 'base64url')
  const tag = Buffer.from(parts[2]!, 'base64url')
  const ciphertext = Buffer.from(parts[3]!, 'base64url')
  if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH) {
    throw new Error('Неверный формат зашифрованных данных')
  }

  try {
    const decipher = createDecipheriv(ALGORITHM, k, iv, { authTagLength: TAG_LENGTH })
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
  } catch {
    throw new Error('Не удалось расшифровать: неверный ключ или данные повреждены')
  }
}
