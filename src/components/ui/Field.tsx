import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from './cn'

/** Общая обвязка поля: подпись, подсказка, ошибка. Ошибка — ink + иконка + текст, без красного. */
export function FieldShell({
  id,
  label,
  hint,
  error,
  optional,
  children,
  className,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  optional?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-body-sm font-medium text-ink">
        {label}
        {optional ? <span className="font-normal text-ink-muted"> — необязательно</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-caption text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-caption font-medium text-ink">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function describedBy(id: string, hint?: string, error?: string) {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}

export const controlClasses = (hasError: boolean) =>
  cn(
    'w-full rounded-sm bg-surface px-3 text-body text-ink placeholder:text-ink-muted',
    'transition-colors duration-200 ease-calm disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-70',
    'focus-visible:border-accent focus-visible:bg-surface',
    hasError ? 'border-2 border-ink' : 'border border-border hover:border-ink-muted',
  )
