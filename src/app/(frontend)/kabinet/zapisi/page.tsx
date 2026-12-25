import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { MyRequestsList } from '@/components/excursion/MyRequestsList'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { listMyExcursionRequests } from '@/data/excursions'
import { getSessionDoc } from '@/data/session'

import { cancelExcursionRequest } from './actions'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Мои записи — Мама рядом',
  robots: { index: false },
}

/** Мои записи — screens.md 3.23. Пока только экскурсии; мероприятия добавятся вместе с афишей. */
export default async function MyRequestsPage() {
  const user = await getSessionDoc()
  if (!user) redirect(`/vhod?next=${encodeURIComponent('/kabinet/zapisi')}`)

  const items = await listMyExcursionRequests(user)

  return (
    <div className="flex flex-col gap-6">
      <ScreenTitle title="Мои записи" lead="Роддом подтверждает заявку в течение двух рабочих дней и пишет на email." />
      {items.length ? (
        <MyRequestsList items={items} cancelAction={cancelExcursionRequest} />
      ) : (
        <EmptyState
          title="Записей пока нет"
          description="Посмотрите ближайшие экскурсии в карточках роддомов."
          action={
            <div className="flex flex-col items-center gap-2">
              <ButtonLink href="/roddoma" variant="secondary">
                Роддома и экскурсии
              </ButtonLink>
              <ButtonLink href="/sobytiya" variant="ghost">
                Афиша
              </ButtonLink>
            </div>
          }
        />
      )}
    </div>
  )
}
