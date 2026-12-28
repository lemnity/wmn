/**
 * Ограничение частоты писем с кодом (architecture.md, раздел 5):
 * не чаще 1 письма в минуту и 5 в час — отдельно на email и на IP.
 * Чистая функция: на вход — моменты уже отправленных писем.
 */
export const CODE_LIMIT_PER_MINUTE = 1
export const CODE_LIMIT_PER_HOUR = 5
export const MINUTE_MS = 60 * 1000
export const HOUR_MS = 60 * MINUTE_MS

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSec: number }

function checkOne(sentAt: Date[], now: Date): RateLimitResult {
  const t = now.getTime()
  const lastMinute = sentAt.filter((d) => t - d.getTime() < MINUTE_MS).sort((a, b) => a.getTime() - b.getTime())
  const lastHour = sentAt.filter((d) => t - d.getTime() < HOUR_MS).sort((a, b) => a.getTime() - b.getTime())

  let retryAt = 0
  if (lastMinute.length >= CODE_LIMIT_PER_MINUTE) {
    // Освободится, когда самое старое письмо в окне выйдет за минуту
    const oldest = lastMinute[lastMinute.length - CODE_LIMIT_PER_MINUTE]
    retryAt = Math.max(retryAt, oldest.getTime() + MINUTE_MS)
  }
  if (lastHour.length >= CODE_LIMIT_PER_HOUR) {
    const oldest = lastHour[lastHour.length - CODE_LIMIT_PER_HOUR]
    retryAt = Math.max(retryAt, oldest.getTime() + HOUR_MS)
  }
  if (!retryAt) return { allowed: true }
  return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((retryAt - t) / 1000)) }
}

export function checkCodeRateLimit(input: { byEmail: Date[]; byIp: Date[]; now: Date }): RateLimitResult {
  const a = checkOne(input.byEmail, input.now)
  const b = checkOne(input.byIp, input.now)
  if (a.allowed && b.allowed) return { allowed: true }
  const wait = Math.max(a.allowed ? 0 : a.retryAfterSec, b.allowed ? 0 : b.retryAfterSec)
  return { allowed: false, retryAfterSec: wait }
}
