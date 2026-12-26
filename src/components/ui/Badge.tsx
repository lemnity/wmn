import type { ReactNode } from 'react'

import { cn } from './cn'

/** Без красного: urgent-тона у бейджа нет намеренно (art-direction 2.4). */
export type BadgeTone = 'neutral' | 'accent' | 'secondary' | 'success' | 'wash'

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-surface-sunken text-ink',
  accent: 'bg-accent-soft text-accent-ink',
  secondary: 'bg-secondary-soft text-secondary',
  success: 'bg-success-soft text-success',
  wash: 'bg-wash-warning-soft text-wash-warning-ink',
}

export type BadgeProps = {
  tone?: BadgeTone
  /** Иконка обязательна, если бейдж передаёт статус: цвет не единственный носитель смысла. */
  icon?: ReactNode
  className?: string
  children: ReactNode
}

/** Статус: «Санитарные дни 3–17 марта», «Подтверждена», «Платно». */
export function Badge({ tone = 'neutral', icon, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-caption font-medium whitespace-nowrap [&_svg]:size-4',
        toneClasses[tone],
        className,
      )}
    >
      {icon ? <span aria-hidden="true" className="inline-flex">{icon}</span> : null}
      {children}
    </span>
  )
}

/** Нейтральная метка-категория: «Отдам», «Курсы», «Ленинский район». */
export function Tag({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-pill border border-line bg-surface px-2.5 py-0.5 text-caption font-medium text-ink-muted',
        className,
      )}
    >
      {children}
    </span>
  )
}
