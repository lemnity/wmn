import { ChevronRight } from 'lucide-react'
import Link from 'next/link'

import type { EventView } from '@/data/events'
import { eventTypeLabel } from '@/lib/events'

import { Badge, Tag } from '../ui/Badge'
import { cn } from '../ui/cn'

import { eventPrice, monthShort, seatsText } from './format'

/** День крупной цифрой (Gilroy) и месяц — как в «Моих записях» (screens.md 3.13, 3.23). */
export function DayMark({ day }: { day: string }) {
  return (
    <span aria-hidden="true" className="flex w-12 shrink-0 flex-col items-center leading-none">
      <span className="font-display text-title font-semibold text-accent tabular-nums">
        {Number(day.slice(8, 10))}
      </span>
      <span className="mt-1 text-caption text-ink-muted">{monthShort(day)}</span>
    </span>
  )
}

/** Строка афиши: дата, название, время и место, тип, цена и свободные места чипами. */
export function EventRow({ event, anchor }: { event: EventView; anchor?: boolean }) {
  const seats = seatsText(event.seatsLeft)
  return (
    <li
      data-testid="event-row"
      id={anchor ? `day-${event.day}` : undefined}
      className={cn(
        'relative scroll-mt-24',
        'not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-20 not-first:before:h-px not-first:before:bg-line',
        // Переход по дню календаря подсвечивает строку (motion-safe — мягкая вспышка)
        'target:bg-accent-soft',
      )}
    >
      <Link
        href={`/sobytiya/${event.slug}`}
        className="flex min-h-tap-lg items-start gap-4 px-4 py-4 transition-colors duration-200 ease-calm hover:bg-surface-sunken active:bg-surface-sunken"
      >
        <DayMark day={event.day} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-body font-semibold text-ink">{event.title}</span>
          <span className="text-body-sm text-ink-muted tabular-nums">
            {event.startsAt.slice(11, 16)}, {event.isOnline ? 'онлайн' : event.place}
          </span>
          <span className="mt-1 flex flex-wrap gap-1.5">
            <Tag>{eventTypeLabel(event.type)}</Tag>
            <Badge tone={event.price > 0 ? 'neutral' : 'success'}>{eventPrice(event.price)}</Badge>
            {seats ? (
              <Badge tone={event.seatsLeft === 0 ? 'neutral' : 'accent'}>{seats}</Badge>
            ) : null}
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="mt-1 size-5 shrink-0 text-ink-muted" />
      </Link>
    </li>
  )
}
