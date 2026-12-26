import { ChevronRight } from 'lucide-react'
import Link from 'next/link'

import { formatDayLong } from '@/data/dates'
import type { EventView } from '@/data/events'

import { eventPrice } from '../events/format'
import { DateLeaf } from '../ui/DateLeaf'
import { ListGroup, ListRow } from '../ui/ListGroup'

/** «11:00 · бесплатно» / «18:30 · 1 500 ₽» (home.md 4.2). */
export function eventCaption(e: Pick<EventView, 'startsAt' | 'price'>): string {
  return `${e.startsAt.slice(11, 16)} · ${eventPrice(e.price).toLowerCase()}`
}

/** Подпись строки события: дата целиком — только для диктора, глазами её даёт «листок». */
function Caption({ event }: { event: EventView }) {
  return (
    <>
      <span className="sr-only">{formatDayLong(event.day)}, </span>
      {eventCaption(event)}
    </>
  )
}

/** Группа событий на мобильной главной: «листок» даты слева, ссылка «События ›» в заголовке. */
export function EventsGroup({ title, events }: { title: string; events: EventView[] }) {
  if (!events.length) return null
  return (
    <ListGroup title={title} action={{ href: '/sobytiya', label: 'События' }}>
      {events.map((e) => (
        <ListRow
          key={e.id}
          href={`/sobytiya/${e.slug}`}
          icon={<DateLeaf day={e.day} />}
          wideLeading
          label={e.title}
          description={<Caption event={e} />}
        />
      ))}
    </ListGroup>
  )
}

/** Строки событий внутри бенто-карточки (ПК): каждая — своя ссылка. */
export function EventLinks({ events }: { events: EventView[] }) {
  return (
    <ul className="-mx-2 flex flex-col">
      {events.map((e) => (
        <li key={e.id}>
          <Link
            href={`/sobytiya/${e.slug}`}
            className="flex min-h-tap-lg items-center gap-3 rounded-md px-2 py-2 transition-colors duration-200 ease-calm hover:bg-surface-sunken"
          >
            <DateLeaf day={e.day} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body-sm font-semibold text-ink">{e.title}</span>
              <span className="text-caption text-ink-muted tabular-nums">
                <Caption event={e} />
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
