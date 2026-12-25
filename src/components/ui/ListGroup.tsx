import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { cn } from './cn'

/**
 * Группа строк как в настройках iOS: белый блок радиусом 12px на сером фоне,
 * тонкие разделители с отступом под иконкой, подпись группы сверху и сноска снизу.
 */
export function ListGroup({
  title,
  footer,
  children,
  className,
  'aria-label': ariaLabel,
}: {
  title?: string
  footer?: ReactNode
  children: ReactNode
  className?: string
  'aria-label'?: string
}) {
  return (
    <section aria-label={title ? undefined : ariaLabel} className={cn('flex flex-col gap-2', className)}>
      {title ? <h2 className="px-4 text-body-sm font-semibold text-ink">{title}</h2> : null}
      <ul className="overflow-hidden rounded-md bg-surface">{children}</ul>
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
  className,
}: ListRowProps) {
  const interactive = Boolean(href || onClick)
  const body = (
    <>
      {icon ? (
        <span aria-hidden="true" className={cn('inline-flex shrink-0 [&_svg]:size-6', iconTones[iconTone])}>
          {icon}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col py-3">
        <span className="text-body-sm font-medium text-ink">{label}</span>
        {description ? <span className="text-caption text-ink-muted">{description}</span> : null}
      </span>
      {value ? <span className="max-w-[45%] truncate text-body-sm text-ink-muted">{value}</span> : null}
      {trailing ?? (interactive ? <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" /> : null)}
    </>
  )
  const rowClasses = cn(
    'flex min-h-tap-lg w-full items-center gap-4 px-4 text-left',
    interactive && 'transition-colors duration-200 ease-calm hover:bg-surface-sunken active:bg-surface-sunken',
  )
  const divider = icon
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
