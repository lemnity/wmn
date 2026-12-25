'use client'

import { Check } from 'lucide-react'
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

import { cn } from './cn'

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> & {
  label: ReactNode
  description?: ReactNode
  id?: string
}

/** Нативный чекбокс с крупной тап-зоной (вся строка — подпись). */
export function Checkbox({ label, description, id, className, disabled, ...rest }: CheckboxProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const descId = description ? `${inputId}-desc` : undefined
  return (
    <div className={cn('flex min-h-tap items-start gap-3 py-2', disabled && 'opacity-60', className)}>
      <span className="relative mt-0.5 inline-flex size-6 shrink-0">
        <input
          id={inputId}
          type="checkbox"
          disabled={disabled}
          aria-describedby={descId}
          className={cn(
            'peer size-6 cursor-pointer appearance-none rounded-xs border-2 border-border bg-surface',
            'transition-colors duration-200 ease-calm checked:border-accent checked:bg-accent',
            'disabled:cursor-not-allowed',
          )}
          {...rest}
        />
        <Check
          aria-hidden="true"
          strokeWidth={2.5}
          className="pointer-events-none absolute inset-0 m-auto hidden size-4 text-on-accent peer-checked:block"
        />
      </span>
      <span className="flex flex-col">
        <label htmlFor={inputId} className={cn('text-body text-ink', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
          {label}
        </label>
        {description ? (
          <span id={descId} className="text-caption text-ink-muted">
            {description}
          </span>
        ) : null}
      </span>
    </div>
  )
}
