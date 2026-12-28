import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

/**
 * Шифрование бланков анализов (AES-256-GCM). Отдельный ключ LAB_ENCRYPTION_KEY — не ключ дневника:
 * компрометация или ротация одного не затрагивает другой.
 *
 * Формат: `l1.<iv>.<tag>.<ciphertext>`, части — base64url. Префикс отличается от дневника (`v1`),
 * чтобы по ошибке не расшифровывать чужим ключом и чтобы при переезде в Object Storage
 * хранилище получало ту же строку/байты без изменений.
 */

const ALGORITHM = 'aes-256-gcm'
const VERSION = 'l1'
const KEY_LENGTH = 32
const IV_LENGTH = 12
const TAG_LENGTH = 16
const B64URL = /^[A-Za-z0-9_-]*$/

export function resolveLabKey(key?: Buffer): Buffer {
  if (key) {
    if (key.length !== KEY_LENGTH)
      throw new Error(`Ключ должен быть ${KEY_LENGTH} байта, получено: ${key.length}`)
    return key
  }
  const raw = process.env.LAB_ENCRYPTION_KEY
  if (!raw) throw new Error('Не задан LAB_ENCRYPTION_KEY (base64 от 32 случайных байт)')
  const decoded = Buffer.from(raw, 'base64')
  if (decoded.length !== KEY_LENGTH) {
    throw new Error(
      `LAB_ENCRYPTION_KEY должен быть base64 от ${KEY_LENGTH} байт, получено: ${decoded.length}`,
    )
  }
  return decoded
}

export function encryptBytes(plain: Buffer, key?: Buffer): string {
  const k = resolveLabKey(key)
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, k, iv, { authTagLength: TAG_LENGTH })
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()])
  return [
    VERSION,
    iv.toString('base64url'),
    cipher.getAuthTag().toString('base64url'),
    ciphertext.toString('base64url'),
  ].join('.')
}

export function decryptBytes(payload: string, key?: Buffer): Buffer {
  const k = resolveLabKey(key)
  const parts = payload.split('.')
  if (parts.length !== 4 || parts[0] !== VERSION || !parts.slice(1).every((p) => B64URL.test(p))) {
    throw new Error('Неверный формат зашифрованных данных')
  }
  const iv = Buffer.from(parts[1]!, 'base64url')
  const tag = Buffer.from(parts[2]!, 'base64url')
  const ciphertext = Buffer.from(parts[3]!, 'base64url')
  if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH)
    throw new Error('Неверный формат зашифрованных данных')
  try {
    const decipher = createDecipheriv(ALGORITHM, k, iv, { authTagLength: TAG_LENGTH })
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(ciphertext), decipher.final()])
  } catch {
    throw new Error('Не удалось расшифровать: неверный ключ или данные повреждены')
  }
}

export function encryptLabText(plain: string, key?: Buffer): string {
  return encryptBytes(Buffer.from(plain, 'utf8'), key)
}

export function decryptLabText(payload: string, key?: Buffer): string {
  return decryptBytes(payload, key).toString('utf8')
}
