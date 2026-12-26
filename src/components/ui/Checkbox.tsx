'use client'

import { useId, useState, type ChangeEvent, type InputHTMLAttributes, type ReactNode } from 'react'

import { cn } from './cn'

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> & {
  label: ReactNode
  description?: ReactNode
  id?: string
}

/**
 * Нативный чекбокс с крупной тап-зоной (вся строка — подпись).
 * v4: отмеченный — заливка «сделано» (глубокий шалфей, белая галочка 5.28:1). Когда пользователь
 * ставит отметку, галочка прорисовывается и вокруг расходится мягкая вспышка шалфея — только
 * по действию (не при загрузке экрана) и только motion-safe.
 */
export function Checkbox({
  label,
  description,
  id,
  className,
  disabled,
  onChange,
  ...rest
}: CheckboxProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const descId = description ? `${inputId}-desc` : undefined
  // Счётчик отметок: новый key перезапускает анимацию у галочки и вспышки.
  const [bloom, setBloom] = useState(0)

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event)
    if (event.target.checked) setBloom((n) => n + 1)
  }

  return (
    <div
      className={cn('relative flex min-h-tap items-start gap-3 py-2', disabled && 'opacity-60', className)}
    >
      <span className="relative isolate mt-0.5 inline-flex size-6 shrink-0">
        <input
          id={inputId}
          type="checkbox"
          disabled={disabled}
          aria-describedby={descId}
          onChange={handleChange}
          className={cn(
            'peer size-6 cursor-pointer appearance-none rounded-xs border-2 border-border bg-surface',
            'transition-colors duration-200 ease-calm checked:border-done checked:bg-done hover:border-ink-muted',
            'disabled:cursor-not-allowed',
          )}
          {...rest}
        />
        {bloom > 0 ? (
          <span
            key={`bloom-${bloom}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 hidden rounded-pill bg-sage opacity-0 peer-checked:block motion-safe:animate-check-bloom"
          />
        ) : null}
        <svg
          key={`check-${bloom}`}
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="pointer-events-none absolute inset-0 m-auto hidden size-4 text-on-accent peer-checked:block"
        >
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            pathLength={1}
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 2"
            className={bloom > 0 ? 'motion-safe:animate-check-draw' : undefined}
          />
        </svg>
      </span>
      <span className="flex flex-col">
        <label
          htmlFor={inputId}
          className={cn(
            // Тап-зона — вся строка: подпись растянута псевдоэлементом на контейнер (≥44px).
            // Ссылки внутри подписи поднимаем над ним, чтобы они оставались кликабельными.
            "text-body text-ink after:absolute after:inset-0 after:content-[''] [&_a]:relative [&_a]:z-10",
            disabled ? 'cursor-not-allowed' : 'cursor-pointer',
          )}
        >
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
