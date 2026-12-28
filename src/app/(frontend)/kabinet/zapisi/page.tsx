import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { MyEventsList } from '@/components/events/MyEventsList'
import { MyRequestsList } from '@/components/excursion/MyRequestsList'
import { MyBookingsList } from '@/components/specialists/MyBookingsList'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { listMyEventRegistrations } from '@/data/events'
import { listMyExcursionRequests } from '@/data/excursions'
import { getSessionDoc } from '@/data/session'
import { listMySpecialistBookings } from '@/data/specialistBookings'

import { cancelEventRegistration, cancelExcursionRequest, cancelSpecialistBooking } from './actions'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Мои записи — Мама рядом',
  robots: { index: false },
}

/** Мои записи — screens.md 3.23: экскурсии, специалисты и мероприятия, ближайшие сверху. */
export default async function MyRequestsPage() {
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent('/kabinet/zapisi')}`)

  const [items, bookings, events] = await Promise.all([
    listMyExcursionRequests(user),
    listMySpecialistBookings(user),
    listMyEventRegistrations(user),
  ])

  return (
    <div className="flex flex-col gap-6">
      <ScreenTitle back={{ href: '/kabinet', label: 'Профиль' }} title="Мои записи" lead="Экскурсии, приёмы у специалистов и события, на которые вы записались. Ближайшие сверху." />
      {items.length ? (
        <section aria-labelledby="zapisi-excursions" className="flex flex-col gap-2">
          <h2 id="zapisi-excursions" className="px-4 text-body-sm font-semibold text-ink">
            Экскурсии
          </h2>
          <MyRequestsList items={items} cancelAction={cancelExcursionRequest} />
          <p className="px-4 text-caption text-ink-muted">Роддом подтверждает экскурсию за два рабочих дня и пишет на email.</p>
        </section>
      ) : null}
      {bookings.length ? (
        <section aria-labelledby="zapisi-specialists" className="flex flex-col gap-2">
          <h2 id="zapisi-specialists" className="px-4 text-body-sm font-semibold text-ink">
            Специалисты
          </h2>
          <MyBookingsList items={bookings} cancelAction={cancelSpecialistBooking} />
          <p className="px-4 text-caption text-ink-muted">Специалист сам позвонит, чтобы подтвердить время.</p>
        </section>
      ) : null}
      {events.length && !user.quietMode ? (
        <section aria-labelledby="zapisi-events" className="flex flex-col gap-2">
          <h2 id="zapisi-events" className="px-4 text-body-sm font-semibold text-ink">
            Мероприятия
          </h2>
          <MyEventsList items={events} cancelAction={cancelEventRegistration} />
        </section>
      ) : null}
      {items.length || bookings.length || (events.length && !user.quietMode) ? null : (
        <EmptyState
          title="Записей пока нет"
          description="Экскурсии — в карточках роддомов, приёмы — в карточках специалистов, лекции и встречи — в событиях."
          action={
            <div className="flex flex-col items-center gap-2">
              <ButtonLink href="/roddoma" variant="secondary">
                Роддома и экскурсии
              </ButtonLink>
              <ButtonLink href="/sobytiya" variant="ghost">
                События
              </ButtonLink>
            </div>
          }
        />
      )}
    </div>
  )
}
