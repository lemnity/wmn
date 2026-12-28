import Link from 'next/link'

import type { CancelState } from '@/app/(frontend)/kabinet/zapisi/actions'
import type { MyEventRegistrationView } from '@/data/events'

import { CancelRequestButton } from '../excursion/CancelRequestButton'
import { cn } from '../ui/cn'

import { DayMark } from './EventRow'
import { eventWhen } from './format'

/** Записи на мероприятия в «Моих записях» — screens.md 3.23, тот же вид, что у экскурсий. */
export function MyEventsList({
  items,
  cancelAction,
}: {
  items: MyEventRegistrationView[]
  cancelAction: (prev: CancelState, formData: FormData) => Promise<CancelState>
}) {
  return (
    <ul aria-label="Записи на мероприятия" className="overflow-hidden rounded-md bg-surface">
      {items.map((r) => (
        <li
          key={r.id}
          data-testid="event-registration"
          className={cn(
            'relative flex gap-4 px-4 py-4',
            'not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-20 not-first:before:h-px not-first:before:bg-line',
            r.isPast && 'opacity-70',
          )}
        >
          <DayMark day={r.startsAt.slice(0, 10)} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {r.eventSlug ? (
              <Link href={`/sobytiya/${r.eventSlug}`} className="text-body-sm font-semibold text-ink underline-offset-4 hover:underline">
                {r.eventTitle}
              </Link>
            ) : (
              <p className="text-body-sm font-semibold text-ink">{r.eventTitle}</p>
            )}
            <p className="text-caption text-ink-muted tabular-nums">
              {eventWhen(r.startsAt)} · {r.place}
              {r.isPast ? ' · прошло' : ''}
            </p>
            {r.canCancel ? (
              <CancelRequestButton
                id={r.id}
                action={cancelAction}
                labels={{ start: 'Отменить запись', confirm: 'Отменить запись? Место освободится для другой семьи.' }}
              />
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  )
}
