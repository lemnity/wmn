import type { CSSProperties, ReactNode } from 'react'

import { cn } from './cn'

export type RingProps = {
  /** Сколько сделано. */
  value: number
  /** Из скольких. */
  total: number
  /** Подпись для диктора целиком: «Сделано 3 дела из 5». */
  label: string
  /** Содержимое в центре (обычно число). По умолчанию «value/total». */
  children?: ReactNode
  /** Диаметр, px. По умолчанию 88. */
  size?: number
  /** done — шалфей «сделано» (по умолчанию), accent — лаванда, onInverse — на сливе. */
  tone?: 'done' | 'accent' | 'onInverse'
  animate?: boolean
  className?: string
}

/**
 * Кольцо прогресса («кольцо дел дня», art-direction-v4.md «Визуализации»). Описательное, без оценок:
 * никаких «норма/плохо», никакого красного. role="img" + label; заполнение — ring-fill (motion-safe).
 */
export function Ring({
  value,
  total,
  label,
  children,
  size = 88,
  tone = 'done',
  animate = true,
  className,
}: RingProps) {
  const share = total > 0 ? Math.min(Math.max(value / total, 0), 1) : 0
  const stroke =
    tone === 'accent'
      ? 'stroke-accent'
      : tone === 'onInverse'
        ? 'stroke-path-on-plum'
        : 'stroke-done'
  const track = tone === 'onInverse' ? 'stroke-path-track-on-plum' : 'stroke-viz-track'
  const text = tone === 'onInverse' ? 'text-on-inverse' : 'text-ink'
  return (
    <span
      role="img"
      aria-label={label}
      className={cn('relative inline-grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 44 44"
        className="absolute inset-0 size-full -rotate-90"
        fill="none"
      >
        <circle cx="22" cy="22" r="18" className={track} strokeWidth={5} />
        {share > 0 ? (
          <circle
            cx="22"
            cy="22"
            r="18"
            pathLength={1}
            className={cn(stroke, animate && 'motion-safe:animate-ring-fill')}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${share} 2`}
            style={{ '--path-dash': share } as CSSProperties}
          />
        ) : null}
      </svg>
      <span
        aria-hidden="true"
        className={cn('relative font-display text-title-sm font-semibold tabular-nums', text)}
      >
        {children ?? `${value}/${total}`}
      </span>
    </span>
  )
}
