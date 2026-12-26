import { DEFAULT_TIME_ZONE } from './pregnancy'

/**
 * Уведомления: ежедневное напоминание о задании дня, проверка push-подписок и тексты.
 * Чистые функции без Payload — рассылку и хранение делает src/data/notifications.ts.
 */

/** Отправитель: так подписаны push и письма. */
export const SENDER_NAME = 'Мама рядом'

/**
 * Тексты на экране блокировки и в теме письма: без слов «беременность», «роды», «малыш»,
 * «срок», «неделя N» и медицинских подробностей (rules.md 2.6, art-direction 6).
 */
export const DAILY_REMINDER = {
  title: SENDER_NAME,
  body: 'Задание на сегодня готово',
  /** Куда ведёт нажатие: «Сегодня», список заданий. */
  url: '/#tasks',
  /** Новое напоминание заменяет вчерашнее, а не копится стопкой. */
  tag: 'daily-task',
  emailSubject: 'Задание на сегодня готово',
} as const

export const TEST_PUSH = {
  title: SENDER_NAME,
  body: 'Уведомления включены. Так будет выглядеть напоминание.',
  url: '/kabinet/uvedomleniya',
  tag: 'test',
} as const

/** Слова, которых не должно быть в push и темах писем (проверяется тестом). */
export const FORBIDDEN_LOCKSCREEN_WORDS = [
  'беремен',
  'роды',
  'родов',
  'родах',
  'родам',
  'малыш',
  'срок',
  'недел',
  'выкидыш',
  'ребён',
  'ребен',
] as const

export function hasForbiddenLockscreenWords(text: string): boolean {
  const lower = text.toLocaleLowerCase('ru')
  return FORBIDDEN_LOCKSCREEN_WORDS.some((w) => lower.includes(w))
}

/** Время напоминания на выбор: с 7 утра до 10 вечера, по часу. По умолчанию напоминание выключено. */
export const REMINDER_TIMES = [
  '07:00',
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
] as const
export type ReminderTime = (typeof REMINDER_TIMES)[number]
export const DEFAULT_REMINDER_TIME: ReminderTime = '09:00'

export function isReminderTime(value: unknown): value is ReminderTime {
  return typeof value === 'string' && (REMINDER_TIMES as readonly string[]).includes(value)
}

/**
 * Окно опоздания крона: напоминание на 09:00 уйдёт, если крон пришёл с 09:00 до 09:59.
 * Крон вызывается раз в 5–15 минут (docs/deploy.md); повтор в тот же день отсекает lastReminderOn.
 */
export const REMINDER_WINDOW_MINUTES = 60

const clockFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: DEFAULT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Местные день (`YYYY-MM-DD`) и минуты от полуночи по Челябинску (Asia/Yekaterinburg). */
export function localClock(now: Date): { day: string; minutes: number } {
  const parts = clockFormatter.formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return {
    day: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  }
}

function toMinutes(hhmm: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** Время напоминания `reminderAt` наступило в последние REMINDER_WINDOW_MINUTES минут по Челябинску. */
export function isReminderDue(
  reminderAt: string | null | undefined,
  now: Date,
  windowMinutes = REMINDER_WINDOW_MINUTES,
): boolean {
  if (!reminderAt) return false
  const at = toMinutes(reminderAt)
  if (at === null) return false
  const { minutes } = localClock(now)
  return minutes >= at && minutes < at + windowMinutes
}

/** Значения `dailyReminderAt`, которые сейчас пора отправлять, — для запроса в БД. */
export function dueReminderTimes(
  now: Date,
  windowMinutes = REMINDER_WINDOW_MINUTES,
): ReminderTime[] {
  return REMINDER_TIMES.filter((t) => isReminderDue(t, now, windowMinutes))
}

export type ReminderChannel = {
  id: number
  userId: number
  kind: 'push' | 'vk' | 'email'
  enabled: boolean
  dailyReminderAt: string | null
  /** Местный день последней отправки `YYYY-MM-DD`. */
  lastReminderOn: string | null
}

export type ReminderUser = {
  id: number
  quietMode: boolean
  /** Есть дата этапа (ПДР или дата родов): есть и задания дня. */
  hasDate: boolean
}

export type ReminderRecipient = {
  userId: number
  push: ReminderChannel[]
  email: ReminderChannel | null
}

/**
 * Кому сейчас отправить ежедневное напоминание. Пропускаем:
 * - удалённых (пользователя нет — каналы удаляются вместе с аккаунтом, но на всякий случай);
 * - тихий режим (rules.md 1.6) и без даты этапа (заданий нет);
 * - тех, кому сегодня уже отправили хоть по одному каналу;
 * - если время не наступило или прошло больше окна.
 * VK-бот — этап 4, сейчас не отправляем.
 */
export function selectReminderRecipients(
  channels: ReminderChannel[],
  users: ReminderUser[],
  now: Date,
): ReminderRecipient[] {
  const { day } = localClock(now)
  const usersById = new Map(users.map((u) => [u.id, u]))
  const byUser = new Map<number, ReminderChannel[]>()
  for (const c of channels) {
    const list = byUser.get(c.userId) ?? []
    list.push(c)
    byUser.set(c.userId, list)
  }

  const result: ReminderRecipient[] = []
  for (const [userId, list] of byUser) {
    const user = usersById.get(userId)
    if (!user || user.quietMode || !user.hasDate) continue
    if (list.some((c) => c.lastReminderOn === day)) continue
    const due = list.filter((c) => c.enabled && isReminderDue(c.dailyReminderAt, now))
    const push = due.filter((c) => c.kind === 'push')
    const email = due.find((c) => c.kind === 'email') ?? null
    if (!push.length && !email) continue
    result.push({ userId, push, email })
  }
  return result.sort((a, b) => a.userId - b.userId)
}

/** Push-сервис ответил, что подписки больше нет: её надо удалить. */
export function isGonePushStatus(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410
}

/**
 * Хосты push-сервисов браузеров. Сервер сам отправляет POST на endpoint подписки, поэтому
 * произвольный адрес не принимаем (защита от SSRF): только известные сервисы по HTTPS.
 */
const PUSH_HOST_SUFFIXES = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
]

export type PushSubscriptionInput = {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

const B64URL = /^[A-Za-z0-9_-]+={0,2}$/

/** Проверка подписки из браузера (PushSubscription.toJSON()). Возвращает чистый объект или null. */
export function parsePushSubscription(input: unknown): PushSubscriptionInput | null {
  if (!input || typeof input !== 'object') return null
  const { endpoint, keys } = input as { endpoint?: unknown; keys?: unknown }
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return null
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
  const host = url.hostname.toLowerCase()
  if (!PUSH_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`))) return null

  if (!keys || typeof keys !== 'object') return null
  const { p256dh, auth } = keys as { p256dh?: unknown; auth?: unknown }
  if (typeof p256dh !== 'string' || typeof auth !== 'string') return null
  if (!B64URL.test(p256dh) || !B64URL.test(auth)) return null
  if (p256dh.length < 80 || p256dh.length > 100 || auth.length < 16 || auth.length > 32) return null
  return { endpoint, keys: { p256dh, auth } }
}
