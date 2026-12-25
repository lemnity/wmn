import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'

export type StatTileProps = {
  /** Декоративный эмодзи над плиткой. Красные эмодзи запрещены (❤️ → 💜/🤍). В тихом режиме скрыт. */
  emoji: string
  value: ReactNode
  label: string
  href?: string
  className?: string
}

/**
 * Плитка статистики: белый квадрат радиусом 12px, эмодзи выступает за верхний край,
 * крупное число и подпись. Ставится рядом по 4 (grid-cols-4) на цветной шапке.
 */
export function StatTile({ emoji, value, label, href, className }: StatTileProps) {
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="emoji absolute -top-4 left-1/2 -translate-x-1/2 text-[1.75rem] leading-none drop-shadow-sm select-none"
      >
        {emoji}
      </span>
      <span className="text-title-sm font-bold tabular-nums text-ink">{value}</span>
      <span className="text-caption leading-tight text-ink-muted">{label}</span>
    </>
  )
  const classes = cn(
    'relative flex min-h-[5.5rem] flex-col items-center justify-end gap-0.5 rounded-md bg-surface px-1 pt-5 pb-3 text-center shadow-card in-[.quiet]:pt-3',
    href && 'transition-transform duration-200 ease-calm hover:-translate-y-0.5',
    className,
  )
  return href ? (
    <Link href={href} className={classes}>
      {inner}
    </Link>
  ) : (
    <div className={classes}>{inner}</div>
  )
}

export function StatTiles({ children, label }: { children: ReactNode; label: string }) {
  return (
    <nav aria-label={label} className="grid grid-cols-4 gap-2 pt-7">
      {children}
    </nav>
  )
}
