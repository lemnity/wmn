import { LogIn, Sparkles } from 'lucide-react'
import Link from 'next/link'

import type { ShellVariant } from '../mock'
import { Logo } from './Logo'
import { UrgentButton } from './UrgentButton'

/** Действие шапки: иконка с подписью под ней (как во вкладках) — строкой не помещается на 360–390px. */
const headerAction =
  'inline-flex min-h-12 min-w-tap shrink-0 flex-col items-center justify-center gap-0.5 rounded-md px-1.5 text-[0.75rem] leading-4 font-semibold text-on-hero transition-colors duration-200 ease-calm hover:bg-on-hero/15'

/**
 * Липкая бежевая шапка (bg-hero, продолжается в HeroHeader экрана): логотип слева, справа — одно контекстное действие и всегда — «Срочно».
 * Гость: «Войти» — иконка с видимой подписью (одна иконка без подписи не читалась как вход).
 * Вошедшая и тихий режим: «ИИ-чат» — «искры» (Sparkles) с подписью, а не облачко: облачко читается как «сообщения».
 * Высота 64px + safe-area сверху; от неё отсчитывается верх обычного Sheet.
 */
export function AppHeader({ variant }: { variant: ShellVariant }) {
  return (
    <header data-shell className="sticky top-0 z-30 bg-hero lg:hidden pt-[env(safe-area-inset-top)] text-on-hero">
      <div className="mx-auto flex h-16 max-w-[480px] items-center gap-2 px-gutter">
        <div className="min-w-0 flex-1">
          <Logo />
        </div>
        {variant === 'guest' ? (
          <Link href="/login" className={headerAction}>
            <LogIn aria-hidden="true" className="size-5" strokeWidth={1.75} />
            Войти
          </Link>
        ) : (
          <Link href="/chat" className={headerAction}>
            <Sparkles aria-hidden="true" className="size-5" strokeWidth={1.75} />
            ИИ-чат
          </Link>
        )}
        {/* На бежевой шапке красная пилюля читается сама (5.18:1). На тёмной и графитовой шапке
            контраст красного с фоном < 3:1 — там нужна светлая обводка (on-hero/70: ≥5:1 к шапке). */}
        <UrgentButton className="dark:ring-2 dark:ring-on-hero/70 in-[.quiet]:ring-2 in-[.quiet]:ring-on-hero/70" />
      </div>
    </header>
  )
}
