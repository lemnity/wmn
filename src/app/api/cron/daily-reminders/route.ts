import { runDailyReminders } from '@/data/notifications'
import { json } from '@/lib/auth/http'
import { isCronAuthorized } from '@/lib/cron'

/**
 * Ежедневные напоминания о задании дня. Вызывается планировщиком раз в 5–15 минут (docs/deploy.md):
 * `Authorization: Bearer <CRON_SECRET>` (или заголовок `x-cron-secret`). Без CRON_SECRET в окружении
 * и с неверным секретом — 401. Повторный вызов в тот же день второго напоминания не даст.
 */

async function handle(request: Request) {
  if (!isCronAuthorized(request.headers, process.env.CRON_SECRET)) {
    return json({ error: 'unauthorized' }, 401)
  }
  const stats = await runDailyReminders()
  return json({ ok: true, ...stats })
}

export const POST = handle
export const GET = handle
