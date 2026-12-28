/**
 * Установка PWA и доступность push по платформам. Чистые функции: UA и флаги передаются снаружи,
 * чтобы их можно было проверить тестами и вызвать на клиенте.
 */

export type Platform = 'ios-safari' | 'ios-other' | 'android' | 'other'

export type DeviceInfo = {
  userAgent: string
  /** navigator.platform — iPadOS 13+ притворяется Mac. */
  platform?: string
  maxTouchPoints?: number
}

export function isIos({ userAgent, platform, maxTouchPoints = 0 }: DeviceInfo): boolean {
  return /iPad|iPhone|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1)
}

/** Chrome, Firefox, Edge, Яндекс и встроенные браузеры на iOS помечают себя в UA. */
const IOS_OTHER_BROWSERS =
  /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser|Instagram|FBAN|FBAV|VKClient|Telegram/

export function detectPlatform(device: DeviceInfo): Platform {
  if (isIos(device)) return IOS_OTHER_BROWSERS.test(device.userAgent) ? 'ios-other' : 'ios-safari'
  if (/Android/i.test(device.userAgent)) return 'android'
  return 'other'
}

/**
 * Версия iOS из UA: «iPhone OS 17_2 like Mac OS X». iPadOS в режиме «как на компьютере» шлёт UA
 * Mac — тогда берём «Version/17.2» Safari. Не нашли — null.
 */
export function iosVersion(userAgent: string): { major: number; minor: number } | null {
  const os = /OS (\d+)[_.](\d+)/.exec(userAgent)
  const m = os ?? /Version\/(\d+)\.(\d+)/.exec(userAgent)
  return m ? { major: Number(m[1]), minor: Number(m[2]) } : null
}

/** Web Push на iOS — с 16.4 и только у приложения, добавленного на экран «Домой». */
export function iosSupportsWebPush(userAgent: string): boolean {
  const v = iosVersion(userAgent)
  if (!v) return true // не распознали — не отговариваем, пусть решит браузер
  return v.major > 16 || (v.major === 16 && v.minor >= 4)
}

export type PushAvailability =
  /** Можно просить разрешение. */
  | 'available'
  /** iPhone в Safari, не с экрана «Домой»: сначала инструкция, разрешение не спрашиваем. */
  | 'ios-install-first'
  /** iPhone в другом браузере: push только из Safari через экран «Домой». */
  | 'ios-open-in-safari'
  /** iOS старше 16.4. */
  | 'ios-too-old'
  /** Браузер не умеет push. */
  | 'unsupported'

export function pushAvailability(params: {
  device: DeviceInfo
  standalone: boolean
  /** 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window */
  hasPushApi: boolean
}): PushAvailability {
  const { device, standalone, hasPushApi } = params
  if (isIos(device)) {
    if (!iosSupportsWebPush(device.userAgent)) return 'ios-too-old'
    if (!standalone) {
      return detectPlatform(device) === 'ios-safari' ? 'ios-install-first' : 'ios-open-in-safari'
    }
  }
  return hasPushApi ? 'available' : 'unsupported'
}

/** Закрытие крестиком — пауза на 14 дней; «Не показывать» — навсегда (screens.md 3.21). */
export const INSTALL_PROMPT_SNOOZE_DAYS = 14

/**
 * Показывать ли плавающую подсказку установки:
 * - уже установлено (standalone) — никогда;
 * - «Не показывать» — никогда; закрыли меньше 14 дней назад — нет;
 * - `forced` — человек включает уведомления: показываем сразу, без условий ниже;
 * - иначе только после входа и не на первом экране сессии — не мешаем знакомству.
 */
export function shouldShowInstallPrompt(params: {
  standalone: boolean
  loggedIn: boolean
  /** Сколько экранов открыто за сессию (включая текущий). */
  pageViews: number
  /** ISO-время последнего закрытия или null. */
  dismissedAt: string | null
  neverAgain: boolean
  now: Date
  forced?: boolean
}): boolean {
  const { standalone, loggedIn, pageViews, dismissedAt, neverAgain, now, forced } = params
  if (standalone || neverAgain) return false
  if (forced) return true
  if (dismissedAt) {
    const t = Date.parse(dismissedAt)
    if (Number.isFinite(t) && now.getTime() - t < INSTALL_PROMPT_SNOOZE_DAYS * 86_400_000)
      return false
  }
  return loggedIn && pageViews >= 2
}
