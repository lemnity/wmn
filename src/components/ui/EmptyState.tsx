import type { ReactNode } from 'react'

import { cn } from './cn'

/** Мотив «тропинки»: пунктир пути и точка, откуда начать. Декоративный, в тихом режиме скрыт. */
function PathStart() {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 48" className="h-12 w-30 in-[.quiet]:hidden" fill="none">
      <path
        d="M10 36 C 34 36, 40 14, 64 16 S 98 34, 112 12"
        className="stroke-path-track"
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="0.1 8"
      />
      <circle cx="10" cy="36" r="7" className="fill-path stroke-canvas" strokeWidth={3} />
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

/**
 * Пустое состояние v4: по левому краю, заголовок Unbounded, приглашение к действию в action
 * («Указать дату», «Записать первую мысль»), мотив начала тропинки вместо иллюстрации.
 */
export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-start gap-3 px-1 py-8 text-left', className)}>
      {icon ? (
        <span aria-hidden="true" className="inline-flex text-accent [&_svg]:size-8">
          {icon}
        </span>
      ) : (
        <PathStart />
      )}
      <h3 className="font-display text-title-sm font-medium tracking-[-0.01em] text-ink">{title}</h3>
      {description ? <p className="max-w-[40ch] text-body text-ink-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
