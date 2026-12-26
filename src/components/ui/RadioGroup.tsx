'use client'

import { useId, useState, type ReactNode } from 'react'

import { cn } from './cn'

export type RadioOption<V extends string = string> = {
  value: V
  label: ReactNode
  description?: ReactNode
  disabled?: boolean
}

export type RadioGroupProps<V extends string = string> = {
  legend: string
  /** Скрыть легенду визуально (например, когда вопрос уже стоит заголовком шага). */
  hideLegend?: boolean
  options: RadioOption<V>[]
  value?: V
  defaultValue?: V
  onChange?: (value: V) => void
  name?: string
  className?: string
}

/** Вертикальный список вариантов-карточек на нативных radio. Используется в подборе роддома. */
export function RadioGroup<V extends string = string>({
  legend,
  hideLegend,
  options,
  value,
  defaultValue,
  onChange,
  name,
  className,
}: RadioGroupProps<V>) {
  const autoName = useId()
  const groupName = name ?? autoName
  const [inner, setInner] = useState<V | undefined>(defaultValue)
  const current = value ?? inner

  return (
    <fieldset className={cn('flex min-w-0 flex-col gap-2', className)}>
      <legend className={cn('mb-2 text-title-sm font-semibold text-ink', hideLegend && 'sr-only')}>{legend}</legend>
      {options.map((option) => {
        const id = `${groupName}-${option.value}`
        const checked = current === option.value
        return (
          <label
            key={option.value}
            htmlFor={id}
            className={cn(
              'flex min-h-tap-lg cursor-pointer items-start gap-3 rounded-md border bg-surface p-4',
              'transition-colors duration-200 ease-calm',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
              checked ? 'border-accent/60 bg-accent-soft' : 'border-line-strong hover:bg-surface-sunken',
              option.disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              id={id}
              type="radio"
              name={groupName}
              value={option.value}
              checked={checked}
              disabled={option.disabled}
              onChange={() => {
                setInner(option.value)
                onChange?.(option.value)
              }}
              className={cn(
                'mt-0.5 size-6 shrink-0 appearance-none rounded-full border-2 border-border bg-surface',
                'checked:border-accent checked:bg-accent checked:shadow-[inset_0_0_0_4px_var(--color-surface)]',
                'focus-visible:outline-none',
              )}
            />
            <span className="flex flex-col">
              <span className="text-body font-medium text-ink">{option.label}</span>
              {option.description ? <span className="text-caption text-ink-muted">{option.description}</span> : null}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
