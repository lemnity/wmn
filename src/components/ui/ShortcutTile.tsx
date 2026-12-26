import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'
import { IconBadge, type IconBadgeTone } from './IconBadge'

/**
 * Плитка-раздел главной (home.md 4.3): иконка в подложке и подпись-факт по левому краю,
 * карточка в стиле референса — rounded-xl, тонкая рамка, лёгкая тень.
 */
export function ShortcutTile({
  href,
  icon,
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
        'group flex min-h-[7.5rem] flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-xs',
        'transition-[translate,box-shadow] duration-200 ease-calm hover:-translate-y-0.5 hover:shadow-card active:translate-y-0 motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <IconBadge icon={icon} tone={iconTone} />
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
