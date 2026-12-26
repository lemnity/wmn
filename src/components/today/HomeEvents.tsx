import Link from 'next/link'

import { formatDayLong } from '@/data/dates'
import type { EventView } from '@/data/events'
import { dayDiff, monthShort, weekdayOf } from '@/lib/homeCharts'
import { plural } from '@/data/labels'

import { eventPrice } from '../events/format'
import { cn } from '../ui/cn'

/** «11:00, бесплатно» / «18:30, 1 500 ₽» — словами, без «·». */
export function eventCaption(e: Pick<EventView, 'startsAt' | 'price'>): string {
  return `${e.startsAt.slice(11, 16)}, ${eventPrice(e.price).toLowerCase()}`
}

/** «сегодня», «завтра», «через 5 дней». */
export function relativeDay(today: string, day: string): string {
  const n = dayDiff(today, day)
  if (n <= 0) return 'сегодня'
  if (n === 1) return 'завтра'
  if (n === 2) return 'послезавтра'
  return `через ${n} ${plural(n, ['день', 'дня', 'дней'])}`
}

/**
 * Лента ближайших дней: события по датам на одной линии — пунктир той же «тропинки», точка на дне.
 * Слева дата (число крупно, месяц и день недели), справа строка-ссылка. Строки, не карточки.
 * Дата текстом есть и для диктора: «29 декабря, через 3 дня».
 */
export function EventRibbon({
  events,
  today,
  tone = 'default',
  className,
}: {
  events: EventView[]
  /** `YYYY-MM-DD` — для «через 3 дня»; без него относительная дата не пишется. */
  today?: string
  tone?: 'default' | 'onInverse'
  className?: string
}) {
  if (!events.length) return null
  const inv = tone === 'onInverse'
  return (
    <ol className={cn('flex flex-col', className)}>
      {events.map((e, i) => {
        const rel = today ? relativeDay(today, e.day) : null
        return (
          <li key={e.id} className="grid grid-cols-[3rem_1fr] gap-x-3">
            <span aria-hidden="true" className="flex flex-col pt-3 leading-none">
              <span
                className={cn(
                  'font-display text-title-sm font-semibold tabular-nums',
                  inv ? 'text-on-inverse' : 'text-ink',
                )}
              >
                {Number(e.day.slice(8, 10))}
              </span>
              <span
                className={cn(
                  'mt-1 text-caption',
                  inv ? 'text-on-inverse-muted' : 'text-ink-muted',
                )}
              >
                {monthShort(e.day)}, {weekdayOf(e.day)}
              </span>
            </span>
            <Link
              href={`/sobytiya/${e.slug}`}
              className={cn(
                'group relative flex min-h-tap-lg flex-col justify-center rounded-r-md border-l-2 border-dashed py-3 pr-2 pl-5 transition-colors duration-200 ease-calm',
                inv
                  ? 'border-path-track-on-plum hover:bg-on-inverse/10'
                  : 'border-path-track hover:bg-surface-sunken',
                i === events.length - 1 && 'border-l-transparent',
              )}
            >
              {/* Точка дня на линии */}
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-[1.15rem] -left-[7px] size-3 rounded-pill border-2',
                  inv ? 'border-inverse bg-path-on-plum' : 'border-canvas bg-path',
                )}
              />
              <span
                className={cn(
                  'text-body-sm font-semibold text-balance group-hover:underline group-hover:underline-offset-4',
                  inv ? 'text-on-inverse' : 'text-ink',
                )}
              >
                {e.title}
              </span>
              <span
                className={cn(
                  'text-caption tabular-nums',
                  inv ? 'text-on-inverse-muted' : 'text-ink-muted',
                )}
              >
                <span className="sr-only">{formatDayLong(e.day)}, </span>
                {rel ? `${rel[0].toUpperCase()}${rel.slice(1)} в ` : ''}
                {eventCaption(e)}
              </span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
