import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import { TRIMESTER_WEEKS, type DueCountdown } from '@/lib/homeCharts'

import { cn } from '../ui/cn'

const R = 52
const C = 2 * Math.PI * R

/**
 * Кольцо пути до ПДР (home.md 10.3): дуга — пройденная доля 280 дней, засечки — границы
 * триместров (13 и 27 недель, как на «Яичке»). В центре — сколько дней осталось.
 * Только календарь: без оценок. Тихий режим и этап после родов — не показывается (решает экран).
 */
export function DueRing({
  countdown,
  dueDay,
  tone = 'default',
  className,
}: {
  countdown: DueCountdown
  /** `YYYY-MM-DD` */
  dueDay: string
  tone?: 'default' | 'onInverse'
  className?: string
}) {
  const inv = tone === 'onInverse'
  const label = countdown.isPast
    ? `ПДР ${formatDayLong(dueDay)} прошла`
    : `До ПДР ${countdown.daysLeft} ${plural(countdown.daysLeft, ['день', 'дня', 'дней'])}, ${formatDayLong(dueDay)}. Пройдено ${countdown.percent}% пути, ${countdown.trimester}-й триместр`
  return (
    // В узком квадрате бенто кольцо над подписью, в широкой карточке — рядом (container query).
    <div className={cn('@container', className)}>
      <div className="flex flex-col items-start gap-3 @[15rem]:flex-row @[15rem]:items-center @[15rem]:gap-4">
        <svg
          viewBox="0 0 120 120"
          role="img"
          aria-label={label}
          className="size-24 shrink-0 -rotate-90 @[15rem]:size-28"
        >
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            strokeWidth="10"
            className={inv ? 'stroke-on-inverse/15' : 'stroke-surface-sunken'}
          />
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${(countdown.share * C).toFixed(2)} ${C.toFixed(2)}`}
            className={cn(
              'transition-[stroke-dasharray] duration-700 ease-calm',
              inv ? 'stroke-on-inverse-accent' : 'stroke-accent',
            )}
          />
          {TRIMESTER_WEEKS.map((w) => {
            const a = ((w * 7) / 280) * 2 * Math.PI
            const x1 = 60 + (R - 8) * Math.cos(a)
            const y1 = 60 + (R - 8) * Math.sin(a)
            const x2 = 60 + (R + 8) * Math.cos(a)
            const y2 = 60 + (R + 8) * Math.sin(a)
            return (
              <line
                key={w}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth="2.5"
                strokeLinecap="round"
                className={inv ? 'stroke-inverse' : 'stroke-surface'}
              />
            )
          })}
          <g className="rotate-90 [transform-origin:60px_60px]">
            <text
              x="60"
              y="60"
              textAnchor="middle"
              className={cn('text-[1.875rem] font-bold', inv ? 'fill-on-inverse' : 'fill-ink')}
            >
              {countdown.daysLeft}
            </text>
            <text
              x="60"
              y="80"
              textAnchor="middle"
              className={cn('text-[0.875rem]', inv ? 'fill-on-inverse-muted' : 'fill-ink-muted')}
            >
              {plural(countdown.daysLeft, ['день', 'дня', 'дней'])}
            </text>
          </g>
        </svg>
        <div aria-hidden="true" className="flex min-w-0 flex-col gap-1">
          <span className={cn('text-caption', inv ? 'text-on-inverse-muted' : 'text-ink-muted')}>
            до ПДР
          </span>
          <span className={cn('text-body font-semibold', inv ? 'text-on-inverse' : 'text-ink')}>
            {formatDayLong(dueDay)}
          </span>
          {/* Триместры: три сегмента, текущий — акцент */}
          <span className="mt-1 flex gap-0.5">
            {[1, 2, 3].map((t) => (
              <span
                key={t}
                className={cn(
                  'h-1.5 w-6 rounded-pill',
                  t <= countdown.trimester
                    ? inv
                      ? 'bg-on-inverse-accent'
                      : 'bg-accent'
                    : inv
                      ? 'bg-on-inverse/20'
                      : 'bg-surface-sunken',
                )}
              />
            ))}
          </span>
          <span className={cn('text-caption', inv ? 'text-on-inverse-muted' : 'text-ink-muted')}>
            {countdown.trimester}-й триместр · {countdown.percent}%
          </span>
        </div>
      </div>
    </div>
  )
}
