import { addDays, daysBetween } from '@/data/dates'

import { cn } from '../ui/cn'

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
]

export type TimelinePeriod = { start: string; end: string }
export type TimelinePoint = { at: string; label?: string }

/**
 * Описательная лента дат: санитарные дни — песочные отрезки (viz-4), экскурсии — лавандовые точки (viz-1),
 * слева «сегодня», под лентой — начала месяцев. Без оценок и без красного. Статичная:
 * оркестрованный момент на этих экранах не нужен.
 *
 * Смысл целиком — в `label` (role="img"): цвет и положение только дублируют текст рядом.
 * Даты — дни `YYYY-MM-DD` (или ISO — берём первые 10 символов).
 */
export function DateTimeline({
  start,
  days = 60,
  periods = [],
  points = [],
  label,
  showPointLabels = false,
  className,
}: {
  /** Сегодня по Челябинску. */
  start: string
  /** Сколько дней показывать. */
  days?: number
  periods?: TimelinePeriod[]
  points?: TimelinePoint[]
  /** Текст для диктора целиком: «Санитарные дни 9–22 января. Экскурсии 14 и 28 января.» */
  label: string
  /** Подписи точек над лентой (карточка роддома). */
  showPointLabels?: boolean
  className?: string
}) {
  const frac = (day: string) =>
    Math.min(Math.max(daysBetween(start, day.slice(0, 10)) / days, 0), 1)
  const end = addDays(start, days)

  // Начала месяцев внутри окна; слишком близкие к «сегодня» пропускаем, чтобы подписи не слипались.
  const months: { at: number; name: string; labeled: boolean }[] = []
  let cursor = `${start.slice(0, 7)}-01`
  for (let i = 0; i < 14; i++) {
    const [y, m] = cursor.split('-').map(Number)
    const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
    if (next > end) break
    const at = frac(next)
    const [, nm] = next.split('-').map(Number)
    if (at > 0.02 && at < 0.98)
      months.push({ at, name: MONTHS_SHORT[nm - 1], labeled: at > 0.17 && at < 0.94 })
    cursor = next
  }

  const visiblePeriods = periods
    .map((p) => ({ from: frac(p.start), to: frac(p.end) }))
    .filter((p) => p.to > 0 && p.from < 1)
  const visiblePoints = points
    .filter((p) => {
      const d = daysBetween(start, p.at.slice(0, 10))
      return d >= 0 && d <= days
    })
    .map((p) => ({ at: frac(p.at), label: p.label }))

  return (
    <div role="img" aria-label={label} className={cn('relative w-full', className)}>
      {showPointLabels && visiblePoints.some((p) => p.label) ? (
        <div aria-hidden="true" className="relative mb-1 h-5">
          {visiblePoints.map((p, i) =>
            p.label ? (
              <span
                key={i}
                className="absolute -translate-x-1/2 text-caption font-medium whitespace-nowrap text-ink tabular-nums"
                style={{ left: `clamp(1.5rem, ${p.at * 100}%, calc(100% - 1.5rem))` }}
              >
                {p.label}
              </span>
            ) : null,
          )}
        </div>
      ) : null}

      <div aria-hidden="true" className="relative h-3">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-pill bg-viz-track" />
        {months.map((m) => (
          <span
            key={m.name}
            className="absolute top-0 h-3 w-px bg-viz-grid"
            style={{ left: `${m.at * 100}%` }}
          />
        ))}
        {visiblePeriods.map((p, i) => (
          <span
            key={i}
            className="absolute top-0 h-3 rounded-pill bg-viz-4 ring-2 ring-surface"
            style={{
              left: `${p.from * 100}%`,
              width: `max(0.75rem, ${(p.to - p.from) * 100}%)`,
            }}
          />
        ))}
        {visiblePoints.map((p, i) => (
          <span
            key={i}
            className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-viz-1 ring-2 ring-surface"
            style={{ left: `${p.at * 100}%` }}
          />
        ))}
        {/* «сегодня» — короткая метка в начале ленты */}
        <span className="absolute top-1/2 left-0 size-3 -translate-y-1/2 rounded-pill border-2 border-ink bg-surface" />
      </div>

      <div aria-hidden="true" className="relative mt-1.5 h-5 text-caption text-ink-muted">
        <span className="absolute left-0">сегодня</span>
        {months
          .filter((m) => m.labeled)
          .map((m) => (
            <span
              key={m.name}
              className="absolute -translate-x-1/2"
              style={{ left: `${m.at * 100}%` }}
            >
              {m.name}
            </span>
          ))}
      </div>
    </div>
  )
}
