import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { MyEventsList } from '@/components/events/MyEventsList'
import { MyRequestsList } from '@/components/excursion/MyRequestsList'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { listMyEventRegistrations } from '@/data/events'
import { listMyExcursionRequests } from '@/data/excursions'
import { getSessionDoc } from '@/data/session'

import { cancelEventRegistration, cancelExcursionRequest } from './actions'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Мои записи — Мама рядом',
  robots: { index: false },
}

/** Мои записи — screens.md 3.23: экскурсии и мероприятия, ближайшие сверху. */
export default async function MyRequestsPage() {
  const user = await getSessionDoc()
  if (!user) redirect(`/vhod?next=${encodeURIComponent('/kabinet/zapisi')}`)

  const [items, events] = await Promise.all([listMyExcursionRequests(user), listMyEventRegistrations(user)])

  return (
    <div className="flex flex-col gap-6">
      <ScreenTitle title="Мои записи" lead="Роддом подтверждает заявку на экскурсию в течение двух рабочих дней и пишет на email." />
      {items.length ? (
        <section aria-labelledby="zapisi-excursions" className="flex flex-col gap-2">
          <h2 id="zapisi-excursions" className="px-4 text-body-sm font-semibold text-ink">
            Экскурсии
          </h2>
          <MyRequestsList items={items} cancelAction={cancelExcursionRequest} />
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
      {items.length || (events.length && !user.quietMode) ? null : (
        <EmptyState
          title="Записей пока нет"
          description="Посмотрите ближайшие экскурсии в карточках роддомов."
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
