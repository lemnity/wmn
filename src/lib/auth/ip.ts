import { createHmac } from 'node:crypto'

/**
 * IP храним только хэшем (HMAC с секретом): для rate-limit нужно сравнение,
 * а сам адрес — персональные данные, которые нам не нужны (rules.md 2.1).
 */
export function hashIp(ip: string, secret: string): string {
  return createHmac('sha256', secret).update(`ip:${ip.trim().toLowerCase()}`).digest('hex')
}

/**
 * IP клиента из заголовков прокси. Первый адрес X-Forwarded-For честен, только если
 * перед приложением стоит наш прокси, который этот заголовок перезаписывает (см. docs/auth.md).
 */
export function clientIp(headers: Headers): string {
  const xff = headers.get('x-forwarded-for')
  if (xff) {
    const first = xff.split(',')[0]?.trim()
    if (first) return first
  }
  return headers.get('x-real-ip')?.trim() || 'unknown'
}
