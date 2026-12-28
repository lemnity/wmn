import type { Payload, Where } from 'payload'

import { buildDailyReminderEmail } from '@/email/dailyReminder'
import { hasConsent } from '@/lib/auth/consents'
import {
  DAILY_REMINDER,
  dueReminderTimes,
  isReminderTime,
  localClock,
  selectReminderRecipients,
  type PushSubscriptionInput,
  type ReminderChannel,
} from '@/lib/notifications'
import {
  createWebPushSender,
  getVapidConfig,
  type PushMessage,
  type PushSender,
} from '@/lib/push/webPush'
import type { NotificationChannel, User } from '@/payload-types'

import { getPayloadClient } from './payload'

/**
 * Каналы уведомлений (коллекция notification-channels) и рассылка ежедневных напоминаний.
 * Модуль только для сервера.
 *
 * Модель: у пользовательницы строки push (по одной на устройство) и не больше одной строки email
 * (запасной канал, `enabled`). Время напоминания `dailyReminderAt` одинаково во всех её строках:
 * null — напоминание выключено (по умолчанию). Всё, что делает она сама, идёт от её имени
 * (`overrideAccess: false` + `user`) — чужие подписки access коллекции не покажет и не тронет.
 */

export type NotificationSettings = {
  /** Сколько устройств подписано на push. */
  pushDevices: number
  /** `ЧЧ:ММ` или null — напоминание выключено. */
  reminderAt: string | null
  emailFallback: boolean
}

const COLLECTION = 'notification-channels' as const

function relId(value: number | { id: number } | null | undefined): number | null {
  if (value == null) return null
  return typeof value === 'object' ? value.id : value
}

async function ownChannels(user: User): Promise<NotificationChannel[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: COLLECTION,
    where: { user: { equals: user.id } },
    depth: 0,
    limit: 100,
    pagination: false,
    overrideAccess: false,
    user,
  })
  return docs
}

function settingsFrom(channels: NotificationChannel[]): NotificationSettings {
  return {
    pushDevices: channels.filter((c) => c.kind === 'push').length,
    reminderAt: channels.find((c) => c.dailyReminderAt)?.dailyReminderAt ?? null,
    emailFallback: channels.some((c) => c.kind === 'email' && c.enabled),
  }
}

export async function getNotificationSettings(user: User): Promise<NotificationSettings> {
  return settingsFrom(await ownChannels(user))
}

/**
 * Сохранить push-подписку устройства. Повтор с тем же endpoint обновляет ключи, а не плодит строки.
 * Если этим браузером раньше пользовалась другая учётная запись, её подписку на этот endpoint
 * удаляем: напоминания должны приходить той, кто вошла сейчас.
 */
export async function savePushSubscription(
  user: User,
  subscription: PushSubscriptionInput,
): Promise<void> {
  const payload = await getPayloadClient()
  await payload.delete({
    collection: COLLECTION,
    where: {
      and: [{ endpoint: { equals: subscription.endpoint } }, { user: { not_equals: user.id } }],
    },
    overrideAccess: true,
  })

  const channels = await ownChannels(user)
  const existing = channels.find((c) => c.kind === 'push' && c.endpoint === subscription.endpoint)
  const data = { payload: { endpoint: subscription.endpoint, keys: subscription.keys } }
  if (existing) {
    await payload.update({
      collection: COLLECTION,
      id: existing.id,
      data: { ...data, enabled: true },
      overrideAccess: false,
      user,
    })
    return
  }
  await payload.create({
    collection: COLLECTION,
    data: {
      ...data,
      user: user.id,
      kind: 'push',
      endpoint: subscription.endpoint,
      enabled: true,
      dailyReminderAt: settingsFrom(channels).reminderAt,
    },
    overrideAccess: false,
    user,
  })
}

/** Отписать устройство. Чужой endpoint не найдётся — access вернёт только свои строки. */
export async function removePushSubscription(user: User, endpoint: string): Promise<number> {
  const payload = await getPayloadClient()
  const res = await payload.delete({
    collection: COLLECTION,
    where: { and: [{ kind: { equals: 'push' } }, { endpoint: { equals: endpoint } }] },
    overrideAccess: false,
    user,
  })
  return res.docs.length
}

async function setReminderOnAll(user: User, reminderAt: string | null): Promise<void> {
  const payload = await getPayloadClient()
  await payload.update({
    collection: COLLECTION,
    where: { user: { equals: user.id } },
    data: { dailyReminderAt: reminderAt },
    overrideAccess: false,
    user,
  })
}

/**
 * Ежедневное напоминание: время из списка REMINDER_TIMES или null — выключить.
 * Включить можно, только если есть куда слать: push на устройстве или письма на email.
 */
export async function setDailyReminder(
  user: User,
  reminderAt: string | null,
): Promise<{ ok: true } | { ok: false; error: 'bad_time' | 'no_channel' | 'quiet' }> {
  if (reminderAt !== null && !isReminderTime(reminderAt)) return { ok: false, error: 'bad_time' }
  if (reminderAt !== null && user.quietMode) return { ok: false, error: 'quiet' }
  const channels = await ownChannels(user)
  const s = settingsFrom(channels)
  if (reminderAt !== null && s.pushDevices === 0 && !s.emailFallback)
    return { ok: false, error: 'no_channel' }
  await setReminderOnAll(user, reminderAt)
  return { ok: true }
}

/** Письма на email как запасной канал. Адрес не копируем: берём из профиля в момент отправки. */
export async function setEmailFallback(user: User, enabled: boolean): Promise<void> {
  const payload = await getPayloadClient()
  const channels = await ownChannels(user)
  const row = channels.find((c) => c.kind === 'email')
  if (row) {
    await payload.update({
      collection: COLLECTION,
      id: row.id,
      data: { enabled },
      overrideAccess: false,
      user,
    })
  } else if (enabled) {
    await payload.create({
      collection: COLLECTION,
      data: {
        user: user.id,
        kind: 'email',
        enabled: true,
        dailyReminderAt: settingsFrom(channels).reminderAt,
      },
      overrideAccess: false,
      user,
    })
  }
  // Писем больше нет и push нет — напоминанию некуда идти: выключаем, чтобы экран не врал.
  if (!enabled && settingsFrom(channels).pushDevices === 0) await setReminderOnAll(user, null)
}

/** Выключить напоминания (тихий режим). Подписки устройств остаются, но им ничего не шлём. */
export async function disableReminders(user: User): Promise<void> {
  await setReminderOnAll(user, null)
}

// ——— Рассылка ———

export type ReminderMailer = (message: {
  to: string
  subject: string
  text: string
  html: string
}) => Promise<void>

export type ReminderRunStats = {
  /** Кому отправляли (по любому каналу). */
  users: number
  pushSent: number
  emailSent: number
  /** Удалено протухших подписок (404/410). */
  removed: number
  failed: number
}

function toReminderChannel(c: NotificationChannel): ReminderChannel | null {
  const userId = relId(c.user)
  if (userId === null) return null
  return {
    id: c.id,
    userId,
    kind: c.kind,
    enabled: c.enabled !== false,
    dailyReminderAt: c.dailyReminderAt ?? null,
    lastReminderOn: c.lastReminderOn ?? null,
  }
}

function subscriptionOf(c: NotificationChannel): PushSubscriptionInput | null {
  const p = c.payload as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null
  if (!p || typeof p.endpoint !== 'string') return null
  const { p256dh, auth } = p.keys ?? {}
  if (typeof p256dh !== 'string' || typeof auth !== 'string') return null
  return { endpoint: p.endpoint, keys: { p256dh, auth } }
}

/**
 * Ежедневные напоминания о задании дня (вызывает /api/cron/daily-reminders по расписанию).
 * Выбирает тех, у кого по Челябинску наступило их время, кому сегодня ещё не отправляли,
 * не в тихом режиме, с датой этапа и согласием на данные о здоровье (иначе задания не показать).
 * Сначала помечает день отправки, потом шлёт: повторный вызов крона не даст второго напоминания.
 * Push не дошёл или не включён — письмо, если включён запасной email.
 */
export async function runDailyReminders(
  options: {
    now?: Date
    sender?: PushSender | null
    mailer?: ReminderMailer
    payload?: Payload
  } = {},
): Promise<ReminderRunStats> {
  const now = options.now ?? new Date()
  const payload = options.payload ?? (await getPayloadClient())
  const vapid = getVapidConfig()
  const sender =
    options.sender !== undefined ? options.sender : vapid ? createWebPushSender(vapid) : null
  const mailer: ReminderMailer =
    options.mailer ?? (async (message) => void (await payload.sendEmail(message)))
  const stats: ReminderRunStats = { users: 0, pushSent: 0, emailSent: 0, removed: 0, failed: 0 }

  const times = dueReminderTimes(now)
  if (!times.length) return stats

  const { docs } = await payload.find({
    collection: COLLECTION,
    where: { dailyReminderAt: { in: times } },
    depth: 0,
    limit: 10_000,
    pagination: false,
    overrideAccess: true,
  })
  if (!docs.length) return stats
  const docsById = new Map(docs.map((d) => [d.id, d]))

  const userIds = [
    ...new Set(docs.map((d) => relId(d.user)).filter((id): id is number => id !== null)),
  ]
  const usersRes = await payload.find({
    collection: 'users',
    where: { id: { in: userIds } },
    depth: 0,
    limit: userIds.length,
    pagination: false,
    overrideAccess: true,
    select: { email: true, quietMode: true, stage: true, dueDate: true, birthDate: true },
  })
  const usersById = new Map(usersRes.docs.map((u) => [u.id, u]))

  const recipients = selectReminderRecipients(
    docs.map(toReminderChannel).filter((c): c is ReminderChannel => c !== null),
    usersRes.docs.map((u) => ({
      id: u.id,
      quietMode: Boolean(u.quietMode),
      hasDate: u.stage === 'postpartum' ? Boolean(u.birthDate) : Boolean(u.dueDate),
    })),
    now,
  )

  const { day } = localClock(now)
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const message: PushMessage = {
    title: DAILY_REMINDER.title,
    body: DAILY_REMINDER.body,
    url: DAILY_REMINDER.url,
    tag: DAILY_REMINDER.tag,
  }

  for (const r of recipients) {
    if (!(await hasConsent(payload, r.userId, 'health'))) continue

    // Помечаем все её строки, а не только выбранные: «не дважды за день» — на человека, не на канал.
    const mark: Where = {
      and: [
        { user: { equals: r.userId } },
        { or: [{ lastReminderOn: { exists: false } }, { lastReminderOn: { not_equals: day } }] },
      ],
    }
    const marked = await payload.update({
      collection: COLLECTION,
      where: mark,
      data: { lastReminderOn: day },
      overrideAccess: true,
    })
    // Параллельный вызов крона успел раньше — ему и отправлять.
    if (!marked.docs.length) continue
    stats.users++

    let delivered = false
    if (sender) {
      for (const channel of r.push) {
        const sub = subscriptionOf(docsById.get(channel.id)!)
        if (!sub) continue
        const result = await sender.send(sub, message)
        if (result === 'ok') {
          delivered = true
          stats.pushSent++
        } else if (result === 'gone') {
          await payload.delete({ collection: COLLECTION, id: channel.id, overrideAccess: true })
          stats.removed++
        } else {
          stats.failed++
        }
      }
    }

    const email = usersById.get(r.userId)?.email
    if (!delivered && r.email && email && !email.endsWith('@vk.invalid')) {
      try {
        await mailer({ to: email, ...buildDailyReminderEmail(siteUrl) })
        stats.emailSent++
      } catch {
        stats.failed++
      }
    }
  }

  // В логах только числа — без email и id подписок (rules.md 2.9).
  payload.logger.info({ msg: 'daily reminders', ...stats })
  return stats
}
