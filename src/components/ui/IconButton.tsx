import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { cn } from './cn'

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'> & {
  /** Обязательная подпись для экранного диктора: иконка без текста допустима только с aria-label. */
  label: string
  icon: ReactNode
  variant?: 'ghost' | 'secondary'
}

/** Квадратная кнопка 44×44 с одной иконкой. */
export function IconButton({ label, icon, variant = 'ghost', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-tap shrink-0 items-center justify-center rounded-md text-ink',
        'transition-colors duration-200 ease-calm disabled:cursor-not-allowed disabled:opacity-60',
        variant === 'ghost' && 'bg-transparent hover:bg-surface-sunken active:bg-surface-sunken',
        variant === 'secondary' && 'border border-border bg-surface hover:bg-accent-soft',
        className,
      )}
      {...rest}
    >
      <span aria-hidden="true" className="inline-flex">
        {icon}
      </span>
    </button>
  )
}
