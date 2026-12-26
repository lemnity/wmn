import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'

/**
 * Группа строк v4: блок «молоко» радиусом 20px на «овсе», без тени и рамки,
 * тонкие разделители с отступом под иконкой, подпись группы сверху (без капса) и сноска снизу.
 * Иконки строк — свободные, 22px, лаванда; без подложек.
 */
export function ListGroup({
  title,
  action,
  footer,
  children,
  className,
  'aria-label': ariaLabel,
}: {
  title?: string
  /** Ссылка справа от заголовка: «Все 3 ›», «События ›» (home.md 4.3). */
  action?: { href: string; label: string }
  footer?: ReactNode
  children: ReactNode
  className?: string
  'aria-label'?: string
}) {
  return (
    <section aria-label={title ? undefined : ariaLabel} className={cn('flex flex-col gap-2', className)}>
      {title && action ? (
        <div className="flex items-baseline justify-between gap-3 px-4">
          <h2 className="text-body-sm font-semibold text-ink">{title}</h2>
          <Link
            href={action.href}
            className="-my-3 inline-flex min-h-tap items-center gap-0.5 text-body-sm font-medium text-accent hover:underline hover:underline-offset-4"
          >
            {action.label}
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      ) : title ? (
        <h2 className="px-4 text-body-sm font-semibold text-ink">{title}</h2>
      ) : null}
      <ul className="overflow-hidden rounded-lg bg-surface">{children}</ul>
      {footer ? <div className="px-4 text-caption text-ink-muted">{footer}</div> : null}
    </section>
  )
}

export type ListRowProps = {
  /** Линейная иконка lucide слева, цвет акцента. */
  icon?: ReactNode
  /** Цвет иконки: акцент по умолчанию; urgent — только для «Красных флагов». */
  iconTone?: 'accent' | 'urgent' | 'muted'
  label: ReactNode
  description?: ReactNode
  /** Значение справа серым: «Выкл», «Перинатальный центр». */
  value?: ReactNode
  /** Элемент справа вместо шеврона (переключатель, бейдж). */
  trailing?: ReactNode
  href?: string
  onClick?: () => void
  /** Внешняя ссылка — откроется в новой вкладке. */
  external?: boolean
  /** Слева «листок» даты (44px) вместо иконки 24px — разделитель сдвигается под текст. */
  wideLeading?: boolean
  className?: string
}

const iconTones = { accent: 'text-accent', urgent: 'text-urgent-ink', muted: 'text-ink-muted' }

/** Строка группы. Разделитель рисуется у всех строк, кроме первой, с отступом под иконку. */
export function ListRow({
  icon,
  iconTone = 'accent',
  label,
  description,
  value,
  trailing,
  href,
  onClick,
  external,
  wideLeading,
  className,
}: ListRowProps) {
  const interactive = Boolean(href || onClick)
  const pairRow = Boolean(value) && !description
  const body = (
    <>
      {icon ? (
        <span aria-hidden="true" className={cn('inline-flex shrink-0', !wideLeading && '[&_svg]:size-[22px]', iconTones[iconTone])}>
          {icon}
        </span>
      ) : null}
      {/* Строка «подпись — значение» без описания: подпись не переносим («Мой / роддом»),
          сжимается значение (truncate). С описанием — как раньше: значению своя ширина, подпись переносится. */}
      <span className={cn('flex flex-1 flex-col py-3', pairRow ? 'min-w-min' : 'min-w-0')}>
        <span className={cn('text-body-sm font-medium text-ink', pairRow && 'whitespace-nowrap')}>
          {label}
        </span>
        {description ? <span className="text-caption text-ink-muted">{description}</span> : null}
      </span>
      {value ? <span className="min-w-0 max-w-[45%] truncate text-body-sm text-ink-muted">{value}</span> : null}
      {trailing ?? (interactive ? <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" /> : null)}
    </>
  )
  const rowClasses = cn(
    'flex min-h-tap-lg w-full items-center gap-4 px-4 text-left',
    interactive && 'transition-colors duration-200 ease-calm hover:bg-surface-sunken active:bg-surface-sunken',
  )
  const divider = wideLeading
    ? 'not-first:before:left-[4.75rem]'
    : icon
      ? 'not-first:before:left-14'
      : 'not-first:before:left-4'

  return (
    <li
      className={cn(
        'relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:h-px not-first:before:bg-line',
        divider,
        className,
      )}
    >
      {href ? (
        href.startsWith('/') ? (
          <Link href={href} className={rowClasses}>
            {body}
          </Link>
        ) : (
          <a href={href} className={rowClasses} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            {body}
          </a>
        )
      ) : onClick ? (
        <button type="button" onClick={onClick} className={rowClasses}>
          {body}
        </button>
      ) : (
        <div className={rowClasses}>{body}</div>
      )}
    </li>
  )
}
