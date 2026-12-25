import { LogIn, MessageCircle } from 'lucide-react'
import Link from 'next/link'

import type { ShellVariant } from '../mock'
import { Logo } from './Logo'
import { UrgentButton } from './UrgentButton'

const headerLink =
  'inline-flex min-h-tap items-center gap-1.5 rounded-pill px-3 text-body-sm font-semibold text-on-hero transition-colors duration-200 ease-calm hover:bg-on-hero/15'

/**
 * Липкая цветная шапка (bg-hero, продолжается в HeroHeader экрана): логотип слева, справа — одно контекстное действие и всегда — «Срочно».
 * Гость: «Войти» (иконка с подписью для диктора — иначе на 360–390px не помещается рядом с логотипом и «Срочно»). Вошедшая и тихий режим: ИИ-помощник (иконка с подписью для диктора).
 * Высота 64px + safe-area сверху; от неё отсчитывается верх обычного Sheet.
 */
export function AppHeader({ variant }: { variant: ShellVariant }) {
  return (
    <header className="sticky top-0 z-30 bg-hero pt-[env(safe-area-inset-top)] text-on-hero">
      <div className="mx-auto flex h-16 max-w-[480px] items-center gap-2 px-gutter">
        <div className="min-w-0 flex-1">
          <Logo />
        </div>
        {variant === 'guest' ? (
          <Link href="/vhod" aria-label="Войти" title="Войти" className={`${headerLink} size-tap justify-center px-0`}>
            <LogIn aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </Link>
        ) : (
          <Link href="/chat" aria-label="ИИ-помощник" title="ИИ-помощник" className={`${headerLink} size-tap justify-center px-0`}>
            <MessageCircle aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </Link>
        )}
        {/* Белая обводка отделяет красную пилюлю от цветной шапки (контраст границы ≥ 3:1). */}
        <UrgentButton className="ring-2 ring-on-hero" />
      </div>
    </header>
  )
}
