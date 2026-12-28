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

  const index = Math.max(
    0,
    options.findIndex((option) => option.value === current),
  )

  return (
    <fieldset className={cn('min-w-0', className)}>
      <legend className="sr-only">{label}</legend>
      <div className="relative isolate flex rounded-pill bg-surface-sunken p-1">
        {/* v4: бегунок едет к выбранному варианту (transform, motion-safe); сегменты равной ширины */}
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-1 -z-10 rounded-pill bg-surface shadow-card motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-soft-out"
          style={{
            width: `calc((100% - 0.5rem) / ${options.length})`,
            transform: `translateX(${index * 100}%)`,
          }}
        />
        {options.map((option) => {
          const id = `${name}-${option.value}`
          const checked = current === option.value
          return (
            <label
              key={option.value}
              htmlFor={id}
              className={cn(
                'flex min-h-tap min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center rounded-pill px-2 text-center text-body-sm',
                'transition-colors duration-200 ease-calm',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
                checked ? 'font-semibold text-ink' : 'font-medium text-ink-muted hover:text-ink',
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
