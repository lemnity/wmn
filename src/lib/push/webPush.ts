import { sendNotification, WebPushError } from 'web-push'

import { isGonePushStatus, type PushSubscriptionInput } from '../notifications'

/**
 * Отправка Web Push (VAPID) через пакет web-push. Модуль только для сервера.
 * Ключи — только из окружения (rules.md 2.8): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
 * Изолирован за интерфейсом PushSender: в тестах подменяется моком.
 */

export type PushMessage = { title: string; body: string; url: string; tag?: string }

/** ok — доставлено в push-сервис; gone — подписки больше нет (404/410), её надо удалить. */
export type PushResult = 'ok' | 'gone' | 'error'

export interface PushSender {
  send(subscription: PushSubscriptionInput, message: PushMessage): Promise<PushResult>
}

export type VapidConfig = { publicKey: string; privateKey: string; subject: string }

/** Настройки VAPID из окружения или null, если push не настроен (тогда экран предлагает email). */
export function getVapidConfig(): VapidConfig | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim()
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim()
  const subject = process.env.VAPID_SUBJECT?.trim()
  if (!publicKey || !privateKey || !subject) return null
  return { publicKey, privateKey, subject }
}

/** Публичный ключ для браузера (applicationServerKey). Секретом не является. */
export function getVapidPublicKey(): string | null {
  return getVapidConfig()?.publicKey ?? null
}

export function createWebPushSender(config: VapidConfig): PushSender {
  return {
    async send(subscription, message) {
      try {
        await sendNotification(subscription, JSON.stringify(message), {
          vapidDetails: config,
          // Напоминание о задании дня через сутки уже не нужно.
          TTL: 12 * 60 * 60,
          urgency: 'normal',
          timeout: 10_000,
        })
        return 'ok'
      } catch (error) {
        const status = error instanceof WebPushError ? error.statusCode : undefined
        return isGonePushStatus(status) ? 'gone' : 'error'
      }
    },
  }
}
