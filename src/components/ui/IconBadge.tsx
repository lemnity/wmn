import type { LucideIcon } from 'lucide-react'

import { cn } from './cn'

/** urgent — только «Красные флаги»; wash — мойка; secondary — этап после родов (чат кормящих). */
export type IconBadgeTone = 'accent' | 'urgent' | 'wash' | 'secondary'

const tones: Record<IconBadgeTone, string> = {
  accent: 'bg-accent-soft text-accent',
  urgent: 'bg-urgent-soft text-urgent-ink',
  wash: 'bg-wash-warning-soft text-wash-warning-ink',
  secondary: 'bg-secondary-soft text-secondary',
}

/**
 * Иконка в мягкой круглой подложке вместо эмодзи (home.md 3): lucide, линия 1.75,
 * md — круг 40px с иконкой 20px, sm — 32px с иконкой 16px. Декоративна: смысл несёт подпись рядом.
 * В тихом режиме графитовая сама — токены accent там уже серые.
 */
export function IconBadge({
  icon: Icon,
  tone = 'accent',
  size = 'md',
  className,
}: {
  icon: LucideIcon
  tone?: IconBadgeTone
  size?: 'md' | 'sm'
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-pill',
        size === 'md' ? 'size-10 [&_svg]:size-5' : 'size-8 [&_svg]:size-4',
        tones[tone],
        className,
      )}
    >
      <Icon strokeWidth={1.75} />
    </span>
  )
}
