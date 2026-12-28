import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'

import { ButtonLink } from '../ui/Button'
import { cn } from '../ui/cn'

export type ScreenBack = { href: string; label: string }

/** Единая кнопка «Назад» вида «‹ Профиль»: ghost-ссылка, зона нажатия 44px, иконка вровень с заголовком. */
export function BackLink({ href, label, className }: ScreenBack & { className?: string }) {
  return (
    <nav aria-label="Назад" className={cn('-ml-4 self-start', className)}>
      <ButtonLink
        href={href}
        variant="ghost"
        icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
      >
        {label}
      </ButtonLink>
    </nav>
  )
}

/**
 * Заголовок экрана v4: Gilroy (font-display), по левому краю, пояснение одной фразой.
 * Надзаголовков нет: проп `eyebrow` оставлен ради совместимости и выводится ПОСЛЕ заголовка
 * как короткая подпись (например, «Проверено врачом»), а не над ним.
 * `back` — ссылка «‹ Раздел» над заголовком: путь назад, который работает и при прямом входе
 * (не history.back).
 */
export function ScreenTitle({
  title,
  lead,
  eyebrow,
  aside,
  back,
  className,
}: {
  title: ReactNode
  lead?: ReactNode
  /** Устарело: выводится под заголовком. */
  eyebrow?: ReactNode
  /** Элемент справа от заголовка на ПК (кнопка, кольцо). На мобиле — под пояснением. */
  aside?: ReactNode
  /** Куда ведёт «Назад» и подпись раздела: { href: '/kabinet', label: 'Профиль' }. */
  back?: ScreenBack
  className?: string
}) {
  const header = (
    <header
      className={cn(
        'flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:pt-0',
        back ? 'pt-2' : 'pt-4',
        !back && className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="font-display text-title font-semibold tracking-[-0.02em] text-balance text-ink sm:text-display lg:text-display-lg">
          {title}
        </h1>
        {eyebrow ? <p className="text-body-sm font-medium text-ink-muted">{eyebrow}</p> : null}
        {lead ? <p className="max-w-[60ch] text-body-sm text-ink-muted">{lead}</p> : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </header>
  )
  if (!back) return header
  // С «Назад» верхний отступ даёт сама ссылка: заголовок не уезжает вниз.
  return (
    <div className={cn('flex flex-col', className)}>
      <BackLink {...back} />
      {header}
    </div>
  )
}

/** Заголовок раздела внутри экрана — Gilroy 20px, без иконки в квадрате. */
export function SectionTitle({
  id,
  children,
  aside,
  className,
}: {
  id?: string
  children: ReactNode
  aside?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-3 flex items-baseline justify-between gap-4', className)}>
      <h2 id={id} className="font-display text-title-sm font-semibold tracking-[-0.01em] text-ink">
        {children}
      </h2>
      {aside}
    </div>
  )
}
