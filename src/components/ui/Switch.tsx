'use client'

import { useState } from 'react'

import { cn } from './cn'

export type SwitchProps = {
  /** Подпись для диктора, если рядом нет видимой подписи с htmlFor. */
  label: string
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  disabled?: boolean
  id?: string
}

/** Переключатель iOS-типа: role="switch", 51×31 внутри тап-зоны 44px. Состояние также передаётся положением кружка. */
export function Switch({ label, checked, defaultChecked = false, onChange, disabled, id }: SwitchProps) {
  const [inner, setInner] = useState(defaultChecked)
  const on = checked ?? inner
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        setInner(!on)
        onChange?.(!on)
      }}
      className="inline-flex min-h-tap shrink-0 items-center disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-[31px] w-[51px] items-center rounded-pill border transition-colors duration-200 ease-calm',
          on ? 'border-accent bg-accent' : 'border-border bg-surface-sunken',
        )}
      >
        <span
          className={cn(
            'absolute size-[27px] rounded-pill bg-surface shadow-card ring-1 ring-line-strong transition-transform duration-300 ease-soft-out',
            on ? 'translate-x-[21px]' : 'translate-x-px',
          )}
        />
      </span>
    </button>
  )
}
