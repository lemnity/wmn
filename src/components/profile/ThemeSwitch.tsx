'use client'

import { useSyncExternalStore } from 'react'

import { parseThemePref, THEME_COOKIE, THEME_COOKIE_MAX_AGE, type ThemePref } from '@/lib/theme'

import { SegmentedControl } from '../ui/SegmentedControl'

declare global {
  interface Window {
    __mrApplyTheme?: () => void
  }
}

const OPTIONS: { value: ThemePref; label: string }[] = [
  { value: 'light', label: 'Светлая' },
  { value: 'dark', label: 'Тёмная' },
  { value: 'system', label: 'Системная' },
]

function readPref(): ThemePref {
  const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`))
  return parseThemePref(m?.[1])
}

const EVENT = 'mr-theme-change'

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  return () => window.removeEventListener(EVENT, onChange)
}

/**
 * Переключатель темы в профиле. Значение читается из cookie (useSyncExternalStore: на сервере —
 * «Светлая», как по умолчанию), при выборе пишет cookie и сразу применяет тему скриптом из <head>
 * (window.__mrApplyTheme), без перезагрузки страницы.
 */
export function ThemeSwitch() {
  const pref = useSyncExternalStore<ThemePref>(subscribe, readPref, () => 'light')

  return (
    <SegmentedControl<ThemePref>
      label="Тема"
      options={OPTIONS}
      value={pref}
      onChange={(next) => {
        document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`
        window.__mrApplyTheme?.()
        window.dispatchEvent(new Event(EVENT))
      }}
    />
  )
}
