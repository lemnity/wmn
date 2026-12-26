import { Check } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { cn } from './cn'

export type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> & {
  selected?: boolean
  icon?: ReactNode
}

/** Фильтр-переключатель. Состояние передаётся через aria-pressed и галочку, не только цветом. */
export function Chip({ selected = false, icon, className, children, type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex min-h-tap shrink-0 items-center gap-1.5 rounded-pill border px-4 text-body-sm font-medium',
        'transition-colors duration-200 ease-calm disabled:cursor-not-allowed disabled:opacity-60',
        selected
          ? 'border-accent/45 bg-accent-soft text-accent-ink'
          : 'border-line-strong bg-surface text-ink hover:border-accent/30 hover:bg-accent-soft/60',
        className,
      )}
      {...rest}
    >
      {selected ? (
        <Check aria-hidden="true" className="size-4" strokeWidth={2} />
      ) : icon ? (
        <span aria-hidden="true" className="inline-flex [&_svg]:size-4">
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  )
}

/** Горизонтальная лента чипов с прокруткой. */
export function ChipGroup({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('-mx-gutter flex gap-2 overflow-x-auto px-gutter py-1 [scrollbar-width:none]', className)}
    >
      {children}
    </div>
  )
}
