import { timingSafeEqual } from 'node:crypto'

/**
 * Проверка секрета крона: `Authorization: Bearer <CRON_SECRET>` или `x-cron-secret: <CRON_SECRET>`.
 * Без секрета в окружении крон выключен. Сравнение за постоянное время — по скорости ответа
 * секрет не подобрать.
 */
export function isCronAuthorized(headers: Headers, secret: string | undefined): boolean {
  const expected = secret?.trim()
  if (!expected) return false
  const auth = headers.get('authorization') ?? ''
  const bearer = /^Bearer\s+(.+)$/i.exec(auth)?.[1]
  const given = Buffer.from((bearer ?? headers.get('x-cron-secret') ?? '').trim())
  const want = Buffer.from(expected)
  return given.length === want.length && timingSafeEqual(given, want)
}
