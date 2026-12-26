import { cn } from './cn'

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
]

/**
 * «Листок календаря» вместо иконки у события (home.md 4.3): число крупно, месяц под ним.
 * Декоративный — полная дата должна быть в подписи строки текстом, для диктора.
 */
export function DateLeaf({
  day,
  tone = 'default',
  className,
}: {
  /** `YYYY-MM-DD` */
  day: string
  /** onInverse — на тёмной бенто-карточке. */
  tone?: 'default' | 'onInverse'
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex w-11 shrink-0 flex-col items-center gap-0.5 rounded-sm py-1.5',
        tone === 'onInverse'
          ? 'bg-on-inverse/10 text-on-inverse-accent'
          : 'bg-accent-soft text-accent-ink',
        className,
      )}
    >
      <span className="font-display text-title-sm leading-none font-medium tabular-nums">
        {Number(day.slice(8, 10))}
      </span>
      <span className="text-caption leading-tight">
        {MONTHS_SHORT[Number(day.slice(5, 7)) - 1]}
      </span>
    </span>
  )
}
