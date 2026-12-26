'use client'

import { useId, useState } from 'react'

import { cn } from './cn'

export type SegmentedOption<V extends string = string> = { value: V; label: string }

export type SegmentedControlProps<V extends string = string> = {
  label: string
  options: SegmentedOption<V>[]
  value?: V
  defaultValue?: V
  onChange?: (value: V) => void
  className?: string
}

/**
 * Переключатель из 2–4 взаимоисключающих вариантов («Лента / Вопросы врачу», «Отдам / Нужно»).
 * Под капотом — нативные radio: стрелки клавиатуры работают без JS-обработчиков.
 */
export function SegmentedControl<V extends string = string>({
  label,
  options,
  value,
  defaultValue,
  onChange,
  className,
}: SegmentedControlProps<V>) {
  const name = useId()
  const [inner, setInner] = useState<V | undefined>(defaultValue ?? options[0]?.value)
  const current = value ?? inner

  return (
    <fieldset className={cn('min-w-0', className)}>
      <legend className="sr-only">{label}</legend>
      <div className="flex gap-1 rounded-pill bg-surface-sunken p-1">
        {options.map((option) => {
          const id = `${name}-${option.value}`
          const checked = current === option.value
          return (
            <label
              key={option.value}
              htmlFor={id}
              className={cn(
                'flex min-h-tap flex-1 cursor-pointer items-center justify-center rounded-pill px-3 text-center text-body-sm font-medium',
                'transition-colors duration-200 ease-calm',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
                checked ? 'bg-surface font-semibold text-ink shadow-card' : 'text-ink-muted hover:text-ink',
              )}
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => {
                  setInner(option.value)
                  onChange?.(option.value)
                }}
                className="sr-only"
              />
              {option.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
