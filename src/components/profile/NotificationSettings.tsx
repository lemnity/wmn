'use client'

import { BellRing, Clock, Mail, Share, Smartphone, SquarePlus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'

import { DEFAULT_REMINDER_TIME, REMINDER_TIMES } from '@/lib/notifications'
import { pushAvailability, type PushAvailability } from '@/lib/pwa'

import { INSTALL_PROMPT_EVENT, isStandaloneDisplay } from '../pwa/InstallPrompt'
import { SW_URL } from '../pwa/ServiceWorkerRegister'
import { Card } from '../ui/Card'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { Switch } from '../ui/Switch'

type ActionResult = { ok: true } | { ok: false; error: string }

export type NotificationSettingsProps = {
  /** Публичный VAPID-ключ; null — push на сервере не настроен. */
  vapidPublicKey: string | null
  pushDevices: number
  reminderAt: string | null
  emailFallback: boolean
  setReminderAction: (reminderAt: string | null) => Promise<ActionResult>
  setEmailFallbackAction: (enabled: boolean) => Promise<ActionResult>
}

type PushState =
  | { kind: 'checking' }
  | { kind: Exclude<PushAvailability, 'available'> }
  | { kind: 'no-server' }
  | { kind: 'denied' }
  | { kind: 'ready'; subscribed: boolean }

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/')
  if (existing) return existing
  await navigator.serviceWorker.register(SW_URL, { scope: '/', updateViaCache: 'none' })
  return navigator.serviceWorker.ready
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration('/')
  return reg ? reg.pushManager.getSubscription() : null
}

function postSubscription(sub: PushSubscription) {
  return fetch('/api/push/subscription', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: sub.toJSON() }),
  })
}

/**
 * Экран «Уведомления» (screens.md 3.17, 3.21): push на этом устройстве, ежедневное напоминание
 * о задании дня и email как запасной канал. Разрешение браузера спрашиваем только по нажатию.
 * iPhone в Safari не с экрана «Домой» — сначала инструкция, без запроса разрешения.
 */
export function NotificationSettings(props: NotificationSettingsProps) {
  const router = useRouter()
  const [push, setPush] = useState<PushState>({ kind: 'checking' })
  const [reminderAt, setReminderAt] = useState(props.reminderAt)
  const [email, setEmail] = useState(props.emailFallback)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      const availability = pushAvailability({
        device: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          maxTouchPoints: navigator.maxTouchPoints,
        },
        standalone: isStandaloneDisplay(),
        hasPushApi:
          'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
      })
      if (availability !== 'available') return setPush({ kind: availability })
      if (!props.vapidPublicKey) return setPush({ kind: 'no-server' })
      if (Notification.permission === 'denied') return setPush({ kind: 'denied' })
      let sub: PushSubscription | null = null
      try {
        sub = Notification.permission === 'granted' ? await currentSubscription() : null
        // Подписка есть в браузере — освежаем её на сервере (могла протухнуть и удалиться).
        if (sub) await postSubscription(sub)
      } catch {
        sub = null
      }
      if (!cancelled) setPush({ kind: 'ready', subscribed: Boolean(sub) })
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [props.vapidPublicKey])

  const hasChannel = props.pushDevices > 0 || email || (push.kind === 'ready' && push.subscribed)

  async function enablePush() {
    if (!props.vapidPublicKey) return
    setError(null)
    setBusy(true)
    try {
      // Только здесь, по нажатию, браузер спрашивает разрешение.
      const permission = await Notification.requestPermission()
      if (permission === 'denied') return setPush({ kind: 'denied' })
      if (permission !== 'granted') return
      const reg = await registration()
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(props.vapidPublicKey),
        }))
      const res = await postSubscription(sub)
      if (!res.ok) {
        await sub.unsubscribe().catch(() => undefined)
        throw new Error('subscribe failed')
      }
      setPush({ kind: 'ready', subscribed: true })
      // Android/Chrome: установленное приложение надёжнее получает уведомления — предложим.
      window.dispatchEvent(new Event(INSTALL_PROMPT_EVENT))
      router.refresh()
    } catch {
      setError('Не получилось включить уведомления. Попробуйте ещё раз чуть позже.')
    } finally {
      setBusy(false)
    }
  }

  async function disablePush() {
    setError(null)
    setBusy(true)
    try {
      const sub = await currentSubscription()
      if (sub) {
        await fetch('/api/push/subscription', {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        })
        await sub.unsubscribe()
      }
      setPush({ kind: 'ready', subscribed: false })
      router.refresh()
    } catch {
      setError('Не получилось выключить. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }

  function saveReminder(next: string | null) {
    setError(null)
    const prev = reminderAt
    setReminderAt(next)
    startTransition(async () => {
      const res = await props.setReminderAction(next)
      if (!res.ok) {
        setReminderAt(prev)
        setError(res.error)
      }
    })
  }

  function saveEmail(next: boolean) {
    setError(null)
    const prev = email
    setEmail(next)
    startTransition(async () => {
      const res = await props.setEmailFallbackAction(next)
      if (!res.ok) {
        setEmail(prev)
        setError(res.error)
      }
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <Notice tone="info" live>
          {error}
        </Notice>
      ) : null}

      {push.kind === 'ios-install-first' ? (
        <Card as="section" aria-labelledby="ios-install-title" className="flex flex-col gap-3">
          <h2 id="ios-install-title" className="text-body font-semibold text-ink">
            Добавьте на экран «Домой»
          </h2>
          <p className="text-body-sm text-ink-muted">
            На iPhone уведомления приходят только от приложения с экрана «Домой» (iOS 16.4 и новее).
            Так оно ещё и откроется в одно касание.
          </p>
          <ol className="flex flex-col gap-3 text-body-sm text-ink">
            <li className="flex items-center gap-3">
              <Share
                aria-hidden="true"
                className="size-6 shrink-0 text-accent"
                strokeWidth={1.75}
              />
              Нажмите «Поделиться» внизу Safari
            </li>
            <li className="flex items-center gap-3">
              <SquarePlus
                aria-hidden="true"
                className="size-6 shrink-0 text-accent"
                strokeWidth={1.75}
              />
              Выберите «На экран „Домой“»
            </li>
            <li className="flex items-center gap-3">
              <Smartphone
                aria-hidden="true"
                className="size-6 shrink-0 text-accent"
                strokeWidth={1.75}
              />
              Откройте приложение с иконки и включите уведомления здесь
            </li>
          </ol>
        </Card>
      ) : null}

      <ListGroup title="На этом устройстве" footer={pushFooter(push)}>
        <ListRow
          icon={<BellRing strokeWidth={1.75} />}
          label="Push-уведомления"
          description={pushDescription(push)}
          trailing={
            push.kind === 'ready' ? (
              <Switch
                label="Push-уведомления на этом устройстве"
                checked={push.subscribed}
                disabled={busy}
                onChange={(on) => void (on ? enablePush() : disablePush())}
              />
            ) : undefined
          }
        />
      </ListGroup>

      <ListGroup
        title="Ежедневное напоминание"
        footer="Время по Челябинску. Приходит не чаще раза в день и только текстом «Задание на сегодня готово»."
      >
        <ListRow
          icon={<Clock strokeWidth={1.75} />}
          label="Задание дня"
          description={
            reminderAt
              ? `Каждый день в ${reminderAt}`
              : hasChannel
                ? 'Выключено'
                : 'Включите push или письма, чтобы напоминание могло прийти'
          }
          trailing={
            <Switch
              label="Ежедневное напоминание о задании дня"
              checked={Boolean(reminderAt)}
              disabled={pending || (!reminderAt && !hasChannel)}
              onChange={(on) => saveReminder(on ? DEFAULT_REMINDER_TIME : null)}
            />
          }
        />
        {reminderAt ? (
          <li className="relative flex min-h-tap-lg items-center gap-4 px-4 before:absolute before:top-0 before:right-0 before:left-14 before:h-px before:bg-line">
            <span aria-hidden="true" className="inline-flex w-6 shrink-0" />
            <label
              htmlFor="reminder-time"
              className="flex-1 py-3 text-body-sm font-medium text-ink"
            >
              Время
            </label>
            <select
              id="reminder-time"
              value={reminderAt}
              disabled={pending}
              onChange={(e) => saveReminder(e.target.value)}
              className="min-h-tap rounded-sm bg-surface-sunken pl-3 text-body-sm font-semibold text-ink tabular-nums focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
            >
              {REMINDER_TIMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </li>
        ) : null}
      </ListGroup>

      <ListGroup
        title="Запасной канал"
        footer="Отправитель — «Мама рядом». Подробностей в теме и тексте нет."
      >
        <ListRow
          icon={<Mail strokeWidth={1.75} />}
          label="Письмо на email"
          description="Если push не дошёл или не включён"
          trailing={
            <Switch
              label="Письмо на email как запасной канал"
              checked={email}
              disabled={pending}
              onChange={saveEmail}
            />
          }
        />
      </ListGroup>
    </div>
  )
}

function pushDescription(push: PushState): string {
  switch (push.kind) {
    case 'checking':
      return 'Проверяем…'
    case 'ready':
      return push.subscribed ? 'Включены' : 'Выключены'
    case 'denied':
      return 'Запрещены в настройках браузера'
    case 'ios-install-first':
      return 'Сначала добавьте приложение на экран «Домой»'
    case 'ios-open-in-safari':
      return 'Откройте сайт в Safari и добавьте на экран «Домой»'
    case 'ios-too-old':
      return 'Нужна iOS 16.4 или новее'
    case 'no-server':
      return 'Пока недоступны'
    case 'unsupported':
      return 'Этот браузер их не поддерживает'
  }
}

function pushFooter(push: PushState): string | undefined {
  switch (push.kind) {
    case 'denied':
      return 'Разрешите уведомления для этого сайта в настройках браузера и вернитесь сюда. Или включите письма на email ниже.'
    case 'ios-too-old':
    case 'unsupported':
    case 'no-server':
    case 'ios-open-in-safari':
      return 'Напоминания можно получать письмом — включите email ниже.'
    case 'ready':
      return 'На экране блокировки — только «Мама рядом» и короткий текст без подробностей.'
    default:
      return undefined
  }
}
