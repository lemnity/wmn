import { phoneDigits } from '@/lib/phone'

/** Ссылки на контакты специалиста. Всё, что не распознали, не превращаем в ссылку. */

export function telHref(phone: string): string | null {
  const d = phoneDigits(phone)
  return d ? `tel:+7${d}` : null
}

/** «example», «@example», «vk.com/example», «https://vk.com/example» → https://vk.com/example */
export function normalizeVk(value: string): string | null {
  const v = value.trim()
  if (!v) return null
  if (/^@?[a-z0-9_.]+$/i.test(v)) return `https://vk.com/${v.replace(/^@/, '')}`
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`)
    if (url.hostname !== 'vk.com' && url.hostname !== 'm.vk.com' && url.hostname !== 'vk.ru') return null
    const path = url.pathname.replace(/^\/+/, '')
    return path ? `https://vk.com/${path}` : null
  } catch {
    return null
  }
}

export function normalizeWebsite(value: string): string | null {
  const v = value.trim()
  if (!v) return null
  if (/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^https?:\/\//i.test(v)) return null
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}
