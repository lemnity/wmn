'use client'

import { Share, SquarePlus, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { detectPlatform, shouldShowInstallPrompt } from '@/lib/pwa'

import { Button } from '../ui/Button'
import { IconButton } from '../ui/IconButton'

const DISMISSED_KEY = 'wmn:installPromptDismissed'
const NEVER_KEY = 'wmn:installPromptNever'
const VIEWS_KEY = 'wmn:pageViews'
/** Даже когда можно показать, ждём немного: человек успевает осмотреться на экране. */
const SHOW_DELAY_MS = 8_000
/** На экстренных экранах ничего не отвлекает; на «Уведомлениях» своя инструкция в тексте экрана. */
const HIDDEN_ON = ['/srochno', '/flagi', '/kabinet/uvedomleniya', '/login']

/**
 * Событие «покажи подсказку сейчас»: экран уведомлений шлёт его, когда человек включает push
 * на Android/Chrome — установленное приложение надёжнее получает уведомления.
 */
export const INSTALL_PROMPT_EVENT = 'wmn:install-prompt'

/** Событие Chrome/Android, в стандартных типах DOM его нет. */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Mode = { kind: 'ios' } | { kind: 'android'; event: BeforeInstallPromptEvent }

export function isStandaloneDisplay(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function read(key: string, storage: 'local' | 'session' = 'local'): string | null {
  try {
    return (storage === 'local' ? window.localStorage : window.sessionStorage).getItem(key)
  } catch {
    // Приватный режим без хранилища: считаем, что подсказку уже закрыли — не надоедаем.
    return key === NEVER_KEY ? '1' : null
  }
}

function write(key: string, value: string, storage: 'local' | 'session' = 'local') {
  try {
    ;(storage === 'local' ? window.localStorage : window.sessionStorage).setItem(key, value)
  } catch {
    // Нет хранилища — просто скрываем до перезагрузки.
  }
}

/**
 * Ненавязчивая подсказка установить приложение (screens.md 3.21).
 * iOS Safari вне standalone: инструкция «Поделиться → На экран „Домой“». Android/Chrome: системный
 * диалог через beforeinstallprompt. Только после входа и не на первом экране сессии; крестик —
 * пауза на 14 дней, «Не показывать» — навсегда. Логика решения — src/lib/pwa.ts.
 */
export function InstallPrompt({ loggedIn = false }: { loggedIn?: boolean }) {
  const pathname = usePathname()
  const [mode, setMode] = useState<Mode | null>(null)
  /** Показ по просьбе экрана «Уведомления»: идёт мимо списка скрытых экранов. */
  const [forced, setForced] = useState(false)

  // Счётчик экранов за сессию: на первом экране подсказку не показываем.
  useEffect(() => {
    const views = Number(read(VIEWS_KEY, 'session') ?? '0') + 1
    write(VIEWS_KEY, String(views), 'session')
  }, [pathname])

  useEffect(() => {
    if (isStandaloneDisplay()) return
    const platform = detectPlatform({
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      maxTouchPoints: navigator.maxTouchPoints,
    })

    const decide = (forced: boolean) =>
      shouldShowInstallPrompt({
        standalone: isStandaloneDisplay(),
        loggedIn,
        pageViews: Number(read(VIEWS_KEY, 'session') ?? '0'),
        dismissedAt: read(DISMISSED_KEY),
        neverAgain: read(NEVER_KEY) !== null,
        now: new Date(),
        forced,
      })

    let timer: ReturnType<typeof setTimeout> | undefined
    let deferred: BeforeInstallPromptEvent | null = null
    const showLater = (next: Mode) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (decide(false)) setMode(next)
      }, SHOW_DELAY_MS)
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      deferred = e as BeforeInstallPromptEvent
      showLater({ kind: 'android', event: deferred })
    }
    const onInstalled = () => {
      clearTimeout(timer)
      deferred = null
      setMode(null)
    }
    const onForced = () => {
      if (!deferred || !decide(true)) return
      clearTimeout(timer)
      setForced(true)
      setMode({ kind: 'android', event: deferred })
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    window.addEventListener(INSTALL_PROMPT_EVENT, onForced)
    if (platform === 'ios-safari') showLater({ kind: 'ios' })

    return () => {
      clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
      window.removeEventListener(INSTALL_PROMPT_EVENT, onForced)
    }
  }, [loggedIn])

  const hiddenHere = HIDDEN_ON.some((p) => pathname?.startsWith(p))
  if (!mode || (hiddenHere && !forced)) return null

  const dismiss = () => {
    write(DISMISSED_KEY, new Date().toISOString())
    setMode(null)
    setForced(false)
  }
  const never = () => {
    write(NEVER_KEY, new Date().toISOString())
    setMode(null)
    setForced(false)
  }

  const install = async () => {
    if (mode.kind !== 'android') return
    try {
      await mode.event.prompt()
      const { outcome } = await mode.event.userChoice
      // Отказ — пауза, как у крестика; согласие — больше не показываем.
      if (outcome === 'accepted') never()
      else dismiss()
    } catch {
      // Событием уже воспользовались (оно одноразовое) — браузер покажет своё меню установки.
      dismiss()
    }
  }

  return (
    <aside
      aria-labelledby="install-prompt-title"
      className="fixed inset-x-0 z-40 mx-auto w-[calc(100%-2*var(--spacing-gutter))] max-w-[448px] rounded-lg bg-surface p-4 text-ink shadow-raised transition-[opacity,translate] duration-300 ease-calm starting:translate-y-2 starting:opacity-0 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+0.75rem)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p id="install-prompt-title" className="text-body font-semibold">
            {mode.kind === 'ios' ? 'Добавьте на экран «Домой»' : 'Приложение на главном экране'}
          </p>
          {mode.kind === 'ios' ? (
            <p className="text-body-sm text-ink-muted">
              Нажмите{' '}
              <Share
                aria-hidden="true"
                className="inline size-5 align-text-bottom text-accent"
                strokeWidth={1.75}
              />{' '}
              «Поделиться», затем{' '}
              <SquarePlus
                aria-hidden="true"
                className="inline size-5 align-text-bottom text-accent"
                strokeWidth={1.75}
              />{' '}
              «На экран „Домой“». Приложение откроется в одно касание и сможет присылать
              напоминания, «Срочно» будет работать без интернета.
            </p>
          ) : (
            <p className="text-body-sm text-ink-muted">
              Откроется в одно касание, напоминания будут приходить надёжнее, «Срочно» будет
              работать без интернета.
            </p>
          )}
        </div>
        <IconButton
          label="Закрыть подсказку"
          icon={<X className="size-5" strokeWidth={1.75} />}
          onClick={dismiss}
          className="-mt-2 -mr-2"
        />
      </div>
      <div className="mt-3 flex flex-col gap-1">
        {mode.kind === 'android' ? (
          <Button variant="secondary" fullWidth onClick={() => void install()}>
            Установить
          </Button>
        ) : (
          <Button variant="secondary" fullWidth onClick={dismiss}>
            Понятно
          </Button>
        )}
        <Button variant="ghost" fullWidth onClick={never}>
          Не показывать
        </Button>
      </div>
    </aside>
  )
}
