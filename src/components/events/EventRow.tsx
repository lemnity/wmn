import { ChevronRight } from 'lucide-react'
import Link from 'next/link'

import type { EventView } from '@/data/events'
import { eventTypeLabel } from '@/lib/events'

import { cn } from '../ui/cn'

import { eventPrice, monthShort, seatsText } from './format'

/** День крупной цифрой и месяц — как в «Моих записях» (screens.md 3.13, 3.23). */
export function DayMark({ day }: { day: string }) {
  return (
    <span aria-hidden="true" className="flex w-12 shrink-0 flex-col items-center leading-none">
      <span className="text-title font-semibold text-accent tabular-nums">
        {Number(day.slice(8, 10))}
      </span>
      <span className="mt-1 text-caption text-ink-muted">{monthShort(day)}</span>
    </span>
  )
}

/** Строка афиши: дата, название, время и место, цена и свободные места. */
export function EventRow({ event }: { event: EventView }) {
  const seats = seatsText(event.seatsLeft)
  return (
    <li
      data-testid="event-row"
      className={cn(
        'relative',
        'not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-20 not-first:before:h-px not-first:before:bg-line',
      )}
    >
      <Link
        href={`/sobytiya/${event.slug}`}
        className="flex min-h-tap-lg items-center gap-4 px-4 py-3 transition-colors duration-200 ease-calm hover:bg-surface-sunken active:bg-surface-sunken"
      >
        <DayMark day={event.day} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-caption text-ink-muted">{eventTypeLabel(event.type)}</span>
          <span className="text-body-sm font-semibold text-ink">{event.title}</span>
          <span className="text-caption text-ink-muted tabular-nums">
            {event.startsAt.slice(11, 16)} · {event.isOnline ? 'онлайн' : event.place}
          </span>
          <span className="text-caption tabular-nums">
            <span className={event.price > 0 ? 'font-medium text-ink' : 'font-medium text-success'}>
              {eventPrice(event.price)}
            </span>
            {seats ? <span className="text-ink-muted"> · {seats}</span> : null}
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
      </Link>
    </li>
  )
}
