import { CalendarX, ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { BookingForm } from '@/components/excursion/BookingForm'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { getExcursionBooking } from '@/data/excursions'
import { getSessionDoc } from '@/data/session'

import { submitExcursionRequest } from './actions'

type Props = { params: Promise<{ slug: string }> }

// Свободные места и сессия — на каждый запрос.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Запись на экскурсию — Мама рядом',
  robots: { index: false },
}

/** Запись на экскурсию — screens.md 3.6. Только для вошедших: гостя отправляем на вход и обратно. */
export default async function ExcursionBookingPage({ params }: Props) {
  const { slug } = await params
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/roddoma/${slug}/ekskursiya`)}`)

  const booking = await getExcursionBooking(slug, user)
  if (!booking) notFound()
  const { maternity, slots } = booking
  const hasFree = slots.some((s) => !s.alreadyBooked)

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Назад">
        <ButtonLink
          href={`/roddoma/${maternity.slug}`}
          variant="ghost"
          icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          К роддому
        </ButtonLink>
      </nav>

      <ScreenTitle
        title={`Экскурсия в ${maternity.name}`}
        lead="Выберите дату и оставьте телефон — роддом подтвердит запись."
      />

      {hasFree ? (
        <BookingForm
          action={submitExcursionRequest.bind(null, maternity.slug)}
          maternity={maternity}
          slots={slots}
          defaultName={user.name ?? ''}
          defaultPhone={user.phone ?? ''}
        />
      ) : (
        <EmptyState
          icon={<CalendarX strokeWidth={1.75} />}
          title="Свободных дат пока нет"
          description={
            slots.length
              ? 'На ближайшие даты вы уже записаны. Статус — в «Моих записях».'
              : 'Роддом обычно публикует даты за 2–3 недели. Загляните позже или позвоните в роддом.'
          }
          action={
            <ButtonLink
              href={slots.length ? '/kabinet/zapisi' : `/roddoma/${maternity.slug}`}
              variant="secondary"
            >
              {slots.length ? 'Мои записи' : 'Телефоны роддома'}
            </ButtonLink>
          }
        />
      )}
    </div>
  )
}
