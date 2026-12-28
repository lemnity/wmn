import { describe, expect, it } from 'vitest'

import {
  detectPlatform,
  iosSupportsWebPush,
  iosVersion,
  pushAvailability,
  shouldShowInstallPrompt,
} from '@/lib/pwa'

const UA = {
  iphoneSafari17:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
  iphoneSafari16_3:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 16_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.3 Mobile/15E148 Safari/604.1',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1',
  ipadDesktop:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
}

describe('detectPlatform', () => {
  it('iPhone: Safari и другие браузеры', () => {
    expect(detectPlatform({ userAgent: UA.iphoneSafari17 })).toBe('ios-safari')
    expect(detectPlatform({ userAgent: UA.iphoneChrome })).toBe('ios-other')
  })

  it('iPad с UA компьютера узнаём по тачу', () => {
    expect(
      detectPlatform({ userAgent: UA.ipadDesktop, platform: 'MacIntel', maxTouchPoints: 5 }),
    ).toBe('ios-safari')
    expect(detectPlatform({ userAgent: UA.mac, platform: 'MacIntel', maxTouchPoints: 0 })).toBe(
      'other',
    )
  })

  it('Android', () => {
    expect(detectPlatform({ userAgent: UA.android })).toBe('android')
  })
})

describe('версия iOS и push', () => {
  it('читает версию из UA', () => {
    expect(iosVersion(UA.iphoneSafari17)).toEqual({ major: 17, minor: 2 })
    expect(iosVersion(UA.ipadDesktop)).toEqual({ major: 17, minor: 1 })
  })

  it('push с iOS 16.4', () => {
    expect(iosSupportsWebPush(UA.iphoneSafari17)).toBe(true)
    expect(iosSupportsWebPush(UA.iphoneSafari16_3)).toBe(false)
    expect(iosSupportsWebPush(UA.iphoneSafari16_3.replace('16_3', '16_4'))).toBe(true)
  })
})

describe('pushAvailability: iOS standalone', () => {
  const iphone = { userAgent: UA.iphoneSafari17 }

  it('iPhone в Safari не с экрана «Домой» — сначала инструкция, без запроса разрешения', () => {
    expect(pushAvailability({ device: iphone, standalone: false, hasPushApi: false })).toBe(
      'ios-install-first',
    )
    // Даже если API вдруг есть — вне standalone не спрашиваем.
    expect(pushAvailability({ device: iphone, standalone: false, hasPushApi: true })).toBe(
      'ios-install-first',
    )
  })

  it('iPhone с экрана «Домой» — можно', () => {
    expect(pushAvailability({ device: iphone, standalone: true, hasPushApi: true })).toBe(
      'available',
    )
  })

  it('iPhone в Chrome — открыть в Safari; старая iOS — недоступно', () => {
    expect(
      pushAvailability({
        device: { userAgent: UA.iphoneChrome },
        standalone: false,
        hasPushApi: false,
      }),
    ).toBe('ios-open-in-safari')
    expect(
      pushAvailability({
        device: { userAgent: UA.iphoneSafari16_3 },
        standalone: true,
        hasPushApi: true,
      }),
    ).toBe('ios-too-old')
  })

  it('Android и компьютер — по наличию API', () => {
    const android = { userAgent: UA.android }
    expect(pushAvailability({ device: android, standalone: false, hasPushApi: true })).toBe(
      'available',
    )
    expect(pushAvailability({ device: android, standalone: false, hasPushApi: false })).toBe(
      'unsupported',
    )
  })
})

describe('shouldShowInstallPrompt', () => {
  const now = new Date('2027-03-10T10:00:00Z')
  const base = {
    standalone: false,
    loggedIn: true,
    pageViews: 2,
    dismissedAt: null,
    neverAgain: false,
    now,
  }

  it('после входа и не на первом экране — показываем', () => {
    expect(shouldShowInstallPrompt(base)).toBe(true)
  })

  it('гостю и на первом экране — нет', () => {
    expect(shouldShowInstallPrompt({ ...base, loggedIn: false })).toBe(false)
    expect(shouldShowInstallPrompt({ ...base, pageViews: 1 })).toBe(false)
  })

  it('уже установлено или «Не показывать» — никогда, даже принудительно', () => {
    expect(shouldShowInstallPrompt({ ...base, standalone: true, forced: true })).toBe(false)
    expect(shouldShowInstallPrompt({ ...base, neverAgain: true, forced: true })).toBe(false)
  })

  it('закрыли — пауза 14 дней', () => {
    expect(shouldShowInstallPrompt({ ...base, dismissedAt: '2027-03-01T10:00:00Z' })).toBe(false)
    expect(shouldShowInstallPrompt({ ...base, dismissedAt: '2027-02-20T10:00:00Z' })).toBe(true)
  })

  it('при включении уведомлений — показываем сразу', () => {
    expect(
      shouldShowInstallPrompt({
        ...base,
        pageViews: 1,
        dismissedAt: '2027-03-09T10:00:00Z',
        forced: true,
      }),
    ).toBe(true)
  })
})
