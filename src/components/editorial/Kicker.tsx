import type { ReactNode } from 'react'

import { cn } from '../ui/cn'

/**
 * Подпись капителью с разрядкой: одно-два слова (art-direction 3 — капс только в коротких метках).
 * Не «бейдж над заголовком»: без подложки, это типографская метка.
 */
export function Kicker({ children, className, as: Tag = 'p' }: { children: ReactNode; className?: string; as?: 'p' | 'span' }) {
  return (
    <Tag className={cn('text-caption font-medium uppercase tracking-[0.12em] text-ink-muted tabular-nums', className)}>
      {children}
    </Tag>
  )
}

/**
 * Шапка раздела журнального типа: номер, тонкая линейка на всю ширину, название.
 *   01 ───────────────
 *   Роддома               Все →
 */
export function SectionMark({
  number,
  title,
  id,
  aside,
  className,
}: {
  number: string
  title: string
  id?: string
  aside?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center gap-3">
        <span className="font-display text-body-sm text-ink-muted italic tabular-nums">{number}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-ink/25" />
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={id} className="font-display text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.01em]">
          {title}
        </h2>
        {aside}
      </div>
    </div>
  )
}

/** Тонкая линейка-разделитель вместо рамок карточек. */
export function Rule({ className, strong }: { className?: string; strong?: boolean }) {
  return <hr className={cn('border-0 h-px', strong ? 'bg-ink/60' : 'bg-ink/15', className)} />
}
