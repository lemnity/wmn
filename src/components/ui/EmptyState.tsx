import type { ReactNode } from 'react'

import { cn } from './cn'

/** Абстрактная иллюстрация «камень и линия горизонта». В тихом режиме скрывается. */
function StoneHorizon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 72"
      className="h-18 w-30 in-[.quiet]:hidden"
      fill="none"
    >
      <path d="M0 56 C 30 50, 50 58, 80 52 S 110 50, 120 54 V72 H0Z" className="fill-surface-sunken" />
      <ellipse cx="62" cy="44" rx="26" ry="16" className="fill-accent-soft" />
      <circle cx="92" cy="18" r="8" className="fill-secondary-soft" />
    </svg>
  )
}

export type EmptyStateProps = {
  title: string
  description?: ReactNode
  /** Иконка вместо иллюстрации (например, для ошибки). */
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-4 py-10 text-center', className)}>
      {icon ? (
        <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-pill bg-surface-sunken text-ink-muted [&_svg]:size-7">
          {icon}
        </span>
      ) : (
        <StoneHorizon />
      )}
      <h3 className="text-title-sm font-semibold text-ink">{title}</h3>
      {description ? <p className="max-w-[32ch] text-body text-ink-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
