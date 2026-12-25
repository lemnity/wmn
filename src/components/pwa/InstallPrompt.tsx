'use client'

import { Share, SquarePlus, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { Button } from '../ui/Button'
import { IconButton } from '../ui/IconButton'

const DISMISSED_KEY = 'wmn:installPromptDismissed'
/** Не показываем сразу: сначала человек знакомится с приложением. */
const SHOW_DELAY_MS = 20_000
/** На экстренных экранах ничего не отвлекает. */
const HIDDEN_ON = ['/srochno', '/flagi']

/** Событие Chrome/Android, в стандартных типах DOM его нет. */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Mode = { kind: 'ios' } | { kind: 'android'; event: BeforeInstallPromptEvent }

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIosSafari() {
  const ua = navigator.userAgent
  const ios =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  // Chrome, Firefox, Edge и встроенные браузеры на iOS помечают себя в UA.
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser|Instagram|FBAN|FBAV|VKClient/.test(ua)
  return ios && !otherBrowser
}

function wasDismissed() {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) !== null
  } catch {
    return true
  }
}

/**
 * Ненавязчивая подсказка установить приложение.
 * iOS Safari: инструкция «Поделиться → На экран „Домой“». Android/Chrome: системный диалог
 * через beforeinstallprompt. Закрытие запоминается в localStorage.
 */
export function InstallPrompt() {
  const pathname = usePathname()
  const [mode, setMode] = useState<Mode | null>(null)

  useEffect(() => {
    if (isStandalone() || wasDismissed()) return

    let timer: ReturnType<typeof setTimeout> | undefined
    const showLater = (next: Mode) => {
      clearTimeout(timer)
      timer = setTimeout(() => setMode(next), SHOW_DELAY_MS)
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      showLater({ kind: 'android', event: e as BeforeInstallPromptEvent })
    }
    const onInstalled = () => {
      clearTimeout(timer)
      setMode(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    if (isIosSafari()) showLater({ kind: 'ios' })

    return () => {
      clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!mode || HIDDEN_ON.some((p) => pathname?.startsWith(p))) return null

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, new Date().toISOString())
    } catch {
      // Приватный режим: просто скрываем до перезагрузки.
    }
    setMode(null)
  }

  const install = async () => {
    if (mode.kind !== 'android') return
    await mode.event.prompt()
    await mode.event.userChoice
    // Повторно этим событием воспользоваться нельзя, а отказ тоже запоминаем.
    dismiss()
  }

  return (
    <aside
      aria-labelledby="install-prompt-title"
      className="fixed inset-x-0 z-40 mx-auto w-[calc(100%-2*var(--spacing-gutter))] max-w-[448px] rounded-lg bg-surface p-4 text-ink shadow-raised transition-[opacity,translate] duration-300 ease-calm starting:translate-y-2 starting:opacity-0 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+0.75rem)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p id="install-prompt-title" className="text-body font-semibold">
            Приложение на главном экране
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
              «На экран „Домой“». «Срочно» будет открываться и без интернета.
            </p>
          ) : (
            <p className="text-body-sm text-ink-muted">
              Откроется в одно касание, «Срочно» будет работать и без интернета.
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
      {mode.kind === 'android' ? (
        <Button variant="secondary" fullWidth className="mt-3" onClick={() => void install()}>
          Установить
        </Button>
      ) : null}
    </aside>
  )
}
