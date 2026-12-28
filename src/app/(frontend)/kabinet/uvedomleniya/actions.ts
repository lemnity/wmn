'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'

import { setDailyReminder, setEmailFallback } from '@/data/notifications'
import { getSessionDoc } from '@/data/session'

/**
 * Настройки уведомлений (screens.md 3.17). Каждая action сама проверяет сессию: она доступна
 * прямым POST. Пишем от имени пользовательницы — права проверяет access коллекции.
 */

export type NotificationActionResult = { ok: true } | { ok: false; error: string }

const ERRORS: Record<string, string> = {
  bad_time: 'Выберите время из списка.',
  no_channel: 'Сначала включите push на этом устройстве или письма на email — иначе напоминанию некуда прийти.',
  quiet: 'В тихом режиме напоминания выключены.',
}

export async function setReminderAction(reminderAt: string | null): Promise<NotificationActionResult> {
  const user = await getSessionDoc()
  if (!user) redirect('/login?next=%2Fkabinet%2Fuvedomleniya')
  try {
    const res = await setDailyReminder(user, reminderAt)
    if (!res.ok) return { ok: false, error: ERRORS[res.error] ?? 'Не получилось сохранить.' }
  } catch {
    return { ok: false, error: 'Не получилось сохранить. Попробуйте ещё раз.' }
  }
  refresh()
  return { ok: true }
}

export async function setEmailFallbackAction(enabled: boolean): Promise<NotificationActionResult> {
  const user = await getSessionDoc()
  if (!user) redirect('/login?next=%2Fkabinet%2Fuvedomleniya')
  if (enabled && user.quietMode) return { ok: false, error: ERRORS.quiet }
  try {
    await setEmailFallback(user, Boolean(enabled))
  } catch {
    return { ok: false, error: 'Не получилось сохранить. Попробуйте ещё раз.' }
  }
  refresh()
  return { ok: true }
}
