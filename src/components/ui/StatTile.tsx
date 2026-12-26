import { ChevronRight, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'
import type { IconBadgeTone } from './IconBadge'

export type StatTileProps = {
  /** Линейная иконка lucide, 22px, без подложки (v4). Эмодзи в интерфейсе не используем. */
  icon: LucideIcon
  iconTone?: IconBadgeTone
  value: ReactNode
  /** Подпись к числу, если нет title: «дневник», «дела». */
  label: string
  /**
   * Название раздела для широкой плитки (ПК): «Дневник», «Вопросы врачу».
   * Показывается под числом мелко.
   */
  title?: string
  /** Подпись к числу при title, уже согласованная: «записей», «запись». По умолчанию — label. */
  unit?: string
  href?: string
  className?: string
}

/**
 * Плитка статистики v4: «молоко», радиус 16px, иконка слева без подложки, число — Unbounded,
 * над ним мелко — название раздела. Ставится сеткой 2×2 на любых экранах. Для досчёта
 * передайте value={<CountUp value={3} />}.
 */
export function StatTile({
  icon,
  iconTone,
  value,
  label,
  title,
  unit,
  href,
  className,
}: StatTileProps) {
  /*
   * v4: иконка свободная (22px, без подложки), крупное число — Unbounded, подпись — Onest.
   * Без тени и подъёма: hover — мягкая лаванда фоном, стрелка справа (от sm), если плитка — ссылка.
   */
  const Icon = icon
  const iconColor =
    iconTone === 'secondary'
      ? 'text-secondary'
      : iconTone === 'wash'
        ? 'text-wash-warning-ink'
        : iconTone === 'urgent'
          ? 'text-urgent-ink'
          : 'text-accent'
  const inner = (
    <>
      <Icon aria-hidden="true" strokeWidth={1.75} className={cn('size-[22px] shrink-0 self-start', iconColor)} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {title ? <span className="text-caption leading-tight text-ink-muted">{title}</span> : null}
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="font-display text-title-sm leading-tight font-semibold tabular-nums text-ink">{value}</span>
          <span className="text-body-sm leading-tight text-ink">{title ? (unit ?? label) : label}</span>
        </span>
      </span>
      {href ? (
        <ChevronRight
          aria-hidden="true"
          strokeWidth={1.75}
          className="hidden size-4 shrink-0 text-ink-muted transition-colors duration-200 ease-calm group-hover:text-accent group-focus-visible:text-accent sm:block"
        />
      ) : null}
    </>
  )
  const classes = cn(
    'relative flex min-h-16 items-center gap-3 rounded-md bg-surface px-3.5 py-3 text-left',
    href && 'group transition-colors duration-200 ease-calm hover:bg-accent-soft focus-visible:bg-accent-soft active:bg-accent-tint',
    className,
  )
  return href ? (
    href.startsWith('/') || href.startsWith('#') ? (
      <Link href={href} className={classes}>
        {inner}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {inner}
      </a>
    )
  ) : (
    <div className={classes}>{inner}</div>
  )
}

export function StatTiles({ children, label }: { children: ReactNode; label: string }) {
  return (
    <nav aria-label={label} className="grid grid-cols-2 gap-2 pt-5 sm:gap-3">
      {children}
    </nav>
  )
}
