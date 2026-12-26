import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'

export type ListItemProps = {
  title: ReactNode
  description?: ReactNode
  meta?: ReactNode
  /** Иконка слева, 24px. */
  leading?: ReactNode
  /** Произвольный элемент справа (бейдж, переключатель). Если есть href — по умолчанию шеврон. */
  trailing?: ReactNode
  href?: string
  className?: string
}

/** Строка списка (двухстрочная, с мета). Оборачивайте в <List>. Для настроек — ListGroup/ListRow. */
export function ListItem({ title, description, meta, leading, trailing, href, className }: ListItemProps) {
  const body = (
    <>
      {leading ? (
        <span aria-hidden="true" className="mt-0.5 inline-flex shrink-0 text-accent [&_svg]:size-6">
          {leading}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body font-medium text-ink">{title}</span>
        {description ? <span className="text-body-sm text-ink-muted">{description}</span> : null}
        {meta ? <span className="mt-1 text-caption text-ink-muted tabular-nums">{meta}</span> : null}
      </span>
      {trailing ?? (href ? <ChevronRight aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ink-muted" /> : null)}
    </>
  )

  const rowClasses = 'flex min-h-tap-lg items-start gap-4 px-4 py-3'

  return (
    <li
      className={cn(
        'relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:h-px not-first:before:bg-line',
        leading ? 'not-first:before:left-14' : 'not-first:before:left-4',
        className,
      )}
    >
      {href ? (
        href.startsWith('/') ? (
          <Link href={href} className={cn(rowClasses, 'transition-colors duration-200 ease-calm hover:bg-surface-sunken')}>
            {body}
          </Link>
        ) : (
          <a href={href} className={cn(rowClasses, 'transition-colors duration-200 ease-calm hover:bg-surface-sunken')}>
            {body}
          </a>
        )
      ) : (
        <div className={rowClasses}>{body}</div>
      )}
    </li>
  )
}

export function List({ className, children, 'aria-label': ariaLabel }: { className?: string; children: ReactNode; 'aria-label'?: string }) {
  return (
    <ul
      aria-label={ariaLabel}
      className={cn('overflow-hidden rounded-lg bg-surface shadow-xs', className)}
    >
      {children}
    </ul>
  )
}
