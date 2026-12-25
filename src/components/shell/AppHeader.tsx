import { LogIn, MessageCircle } from 'lucide-react'
import Link from 'next/link'

import type { ShellVariant } from '../mock'
import { Logo } from './Logo'
import { UrgentButton } from './UrgentButton'

const headerLink =
  'inline-flex min-h-tap items-center gap-1.5 rounded-md px-2 text-body-sm font-medium text-accent transition-colors duration-200 ease-calm hover:bg-accent-soft'

/**
 * Липкая шапка: логотип слева, справа — одно контекстное действие и всегда — «Срочно».
 * Гость: «Войти». Вошедшая и тихий режим: ИИ-помощник (иконка с подписью для диктора).
 * Высота 64px + safe-area сверху; от неё отсчитывается верх обычного Sheet.
 */
export function AppHeader({ variant }: { variant: ShellVariant }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm supports-[backdrop-filter]:bg-surface/90">
      <div className="mx-auto flex h-16 max-w-[480px] items-center gap-2 px-gutter">
        <div className="min-w-0 flex-1">
          <Logo />
        </div>
        {variant === 'guest' ? (
          <Link href="/vhod" className={headerLink}>
            <LogIn aria-hidden="true" className="size-5" strokeWidth={1.75} />
            Войти
          </Link>
        ) : (
          <Link href="/chat" aria-label="ИИ-помощник" title="ИИ-помощник" className={`${headerLink} size-tap justify-center px-0`}>
            <MessageCircle aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </Link>
        )}
        <UrgentButton />
      </div>
    </header>
  )
}
