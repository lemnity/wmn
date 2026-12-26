import type { ReactNode } from 'react'

import { cn } from '../ui/cn'

/**
 * Заголовок экрана v4: Gilroy (font-display), по левому краю, пояснение одной фразой.
 * Надзаголовков нет: проп `eyebrow` оставлен ради совместимости и выводится ПОСЛЕ заголовка
 * как короткая подпись (например, «Проверено врачом»), а не над ним.
 */
export function ScreenTitle({
  title,
  lead,
  eyebrow,
  aside,
  className,
}: {
  title: ReactNode
  lead?: ReactNode
  /** Устарело: выводится под заголовком. */
  eyebrow?: ReactNode
  /** Элемент справа от заголовка на ПК (кнопка, кольцо). На мобиле — под пояснением. */
  aside?: ReactNode
  className?: string
}) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3 pt-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:pt-0',
        className,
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
