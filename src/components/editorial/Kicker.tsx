import type { ReactNode } from 'react'

import { cn } from '../ui/cn'

/**
 * v2 (стилистика референса): короткая подпись над заголовком без капса и разрядки.
 * Компонент оставлен ради совместимости с экранами других агентов.
 */
export function Kicker({ children, className, as: Tag = 'p' }: { children: ReactNode; className?: string; as?: 'p' | 'span' }) {
  return <Tag className={cn('text-caption font-medium text-ink-muted tabular-nums', className)}>{children}</Tag>
}

/**
 * v2: заголовок группы в духе iOS — жирный гротеск, без номера и линейки.
 * Проп number сохранён в API для совместимости и не выводится.
 */
export function SectionMark({
  title,
  id,
  aside,
  className,
}: {
  number?: string
  title: string
  id?: string
  aside?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-baseline justify-between gap-4 px-1', className)}>
      <h2 id={id} className="text-title-sm font-bold text-ink">
        {title}
      </h2>
      {aside}
    </div>
  )
}

/** v2: тонкий разделитель цвета line (проп strong делает его чуть заметнее). */
export function Rule({ className, strong }: { className?: string; strong?: boolean }) {
  return <hr className={cn('h-px border-0', strong ? 'bg-border/40' : 'bg-line', className)} />
}
