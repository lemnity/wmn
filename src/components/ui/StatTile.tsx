import { ChevronRight, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'
import { IconBadge, type IconBadgeTone } from './IconBadge'

export type StatTileProps = {
  /** Линейная иконка lucide в подложке 32px (home.md 3, 5). Эмодзи в интерфейсе не используем. */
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
 * Плитка статистики, полугоризонтальная: белая, радиус 12px; иконка слева, справа число
 * с подписью, над ним мелко — название раздела. Ставится сеткой 2×2 на любых экранах.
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
   * Полугоризонтальная плитка: иконка 40px слева, справа мелко название раздела,
   * под ним число с подписью («3 записи»). Стрелка справа (от sm), если плитка — ссылка.
   * Без title: число и слово-подпись в одну строку.
   */
  const inner = (
    <>
      <IconBadge
        icon={icon}
        tone={iconTone}
        size="md"
        className={cn(
          'shrink-0 transition-colors duration-200 ease-calm max-sm:size-9',
          href &&
            (iconTone ?? 'accent') === 'accent' &&
            'group-hover:bg-accent group-hover:text-on-accent group-focus-visible:bg-accent group-focus-visible:text-on-accent',
          href &&
            iconTone === 'secondary' &&
            'group-hover:bg-secondary group-hover:text-on-secondary group-focus-visible:bg-secondary group-focus-visible:text-on-secondary',
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col">
        {title ? (
          <span className="text-caption leading-tight text-ink-muted">{title}</span>
        ) : null}
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-title-sm font-semibold leading-tight tabular-nums text-ink">
            {value}
          </span>
          <span className="text-body-sm leading-tight text-ink">
            {title ? (unit ?? label) : label}
          </span>
        </span>
      </span>
      {href ? (
        <ChevronRight
          aria-hidden="true"
          strokeWidth={1.75}
          className="hidden size-4 shrink-0 text-ink-muted transition-[translate,color] duration-200 ease-calm group-hover:translate-x-1 group-hover:text-accent group-focus-visible:translate-x-1 group-focus-visible:text-accent motion-reduce:group-hover:translate-x-0 sm:block"
        />
      ) : null}
    </>
  )
  const classes = cn(
    'relative flex min-h-16 items-center gap-3 rounded-md border border-transparent bg-surface px-3 py-3 text-left shadow-card',
    /* Наведение заметное, но мягкое: подъём, глубже тень, лавандовый фон и рамка, иконка заливается акцентом */
    href &&
      'group transition-[translate,box-shadow,background-color,border-color] duration-200 ease-calm hover:-translate-y-1 hover:border-accent-tint hover:bg-accent-soft hover:shadow-raised focus-visible:border-accent-tint focus-visible:bg-accent-soft active:translate-y-0 active:shadow-card motion-reduce:hover:translate-y-0',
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
