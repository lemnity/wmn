import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import type { WeekStripDay } from '@/lib/homeCharts'

import { cn } from '../ui/cn'

function dayLabel(d: WeekStripDay): string {
  const parts = [
    d.isToday ? 'сегодня' : null,
    d.events ? `${d.events} ${plural(d.events, ['событие', 'события', 'событий'])}` : null,
    d.washing ? 'санитарные дни в вашем роддоме' : null,
    d.isDue ? 'ПДР' : null,
  ].filter(Boolean)
  return `${formatDayLong(d.day)}${parts.length ? `: ${parts.join(', ')}` : ''}`
}

/**
 * «Неделя впереди» (home.md 10.4): семь дней с сегодняшнего. Под числом — метки разной формы:
 * точка — событие, полоска — санитарные дни своего роддома (wash-тон), кольцо — ПДР. Форма + подпись в
 * легенде, не только цвет. Список для диктора: каждый день — строка с текстом.
 */
export function WeekStrip({ days, className }: { days: WeekStripDay[]; className?: string }) {
  const hasWashing = days.some((d) => d.washing)
  const hasDue = days.some((d) => d.isDue)
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <ol className="grid grid-cols-7 gap-1">
        {days.map((d) => (
          <li
            key={d.day}
            aria-label={dayLabel(d)}
            className={cn(
              'flex flex-col items-center gap-1 rounded-md py-2',
              d.isToday ? 'bg-accent-soft' : '',
            )}
          >
            <span aria-hidden="true" className="text-caption text-ink-muted">
              {d.weekday}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'inline-flex size-8 items-center justify-center rounded-pill text-body-sm font-semibold tabular-nums',
                d.isToday ? 'bg-accent text-on-accent' : 'text-ink',
                d.isDue && !d.isToday && 'ring-2 ring-accent ring-inset',
              )}
            >
              {d.dayOfMonth}
            </span>
            <span aria-hidden="true" className="flex h-2 items-center gap-0.5">
              {d.events
                ? Array.from({ length: Math.min(3, d.events) }, (_, i) => (
                    <span key={i} className="size-1.5 rounded-pill bg-accent" />
                  ))
                : null}
              {d.washing ? <span className="h-1.5 w-3 rounded-[2px] bg-wash-warning" /> : null}
            </span>
          </li>
        ))}
      </ol>
      <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted">
        <li className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-pill bg-accent" />
          событие
        </li>
        {hasWashing ? (
          <li className="flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-[2px] bg-wash-warning" />
            санитарные дни в вашем роддоме
          </li>
        ) : null}
        {hasDue ? (
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-pill ring-2 ring-accent ring-inset" />
            ПДР
          </li>
        ) : null}
      </ul>
    </div>
  )
}
