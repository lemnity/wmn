import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'
import type { IconBadgeTone } from './IconBadge'

const iconColors: Record<IconBadgeTone, string> = {
  accent: 'text-accent',
  urgent: 'text-urgent-ink',
  wash: 'text-wash-warning-ink',
  secondary: 'text-secondary',
}

/**
 * Плитка-раздел (home.md 4.3), v4: «молоко» радиусом 20px, иконка 24px без подложки,
 * подпись-факт по левому краю. Без тени и подъёма: hover — мягкая лаванда фоном.
 */
export function ShortcutTile({
  href,
  icon: Icon,
  iconTone,
  title,
  caption,
  className,
}: {
  href: string
  icon: LucideIcon
  iconTone?: IconBadgeTone
  title: string
  /** Факт, а не счётчик каталога: «ближайшее 14 января», «доулы, ГВ, психологи». */
  caption?: ReactNode
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'group flex min-h-[7.5rem] flex-col justify-between gap-4 rounded-lg bg-surface p-4',
        'transition-colors duration-200 ease-calm hover:bg-accent-soft active:bg-accent-tint',
        className,
      )}
    >
      <Icon aria-hidden="true" strokeWidth={1.75} className={cn('size-6', iconColors[iconTone ?? 'accent'])} />
      <span className="flex flex-col">
        <span className="text-body-sm font-semibold text-ink">{title}</span>
        {caption ? <span className="text-caption text-ink-muted">{caption}</span> : null}
      </span>
    </Link>
  )
}

/** Сетка плиток-разделов: 2×2 на телефоне, в один ряд на планшете (home.md 9.6). */
export function ShortcutTiles({
  children,
  label = 'Разделы',
}: {
  children: ReactNode
  label?: string
}) {
  return (
    <nav aria-label={label} className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {children}
    </nav>
  )
}
