import { CalendarX, EyeOff } from 'lucide-react'
import type { Metadata } from 'next'

import { EventFilters } from '@/components/events/EventFilters'
import { EventCalendar } from '@/components/events/EventCalendar'
import { EventRow } from '@/components/events/EventRow'
import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { eventsToday, listUpcomingEvents } from '@/data/events'
import { plural } from '@/data/labels'
import { getSession } from '@/data/session'
import {
  eventsHref,
  groupByPeriod,
  hasActiveEventFilters,
  matchesEventFilters,
  parseEventParams,
} from '@/lib/events'

export const metadata: Metadata = {
  title: 'События — Мама рядом',
  description:
    'Лекции в женских консультациях, курсы в роддомах, мастер-классы и форум для будущих и молодых родителей Челябинска и области.',
}

// Свободные места и этап пользовательницы — на каждый запрос.
export const dynamic = 'force-dynamic'

/**
 * События — screens.md 3.13. Открыта всем, вход нужен только для записи.
 * Этап «После родов» не видит событий «подготовка к родам». Тихий режим: раздела нет.
 */
export default async function EventsPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await getSession()

  if (session?.quietMode) {
    return (
      <div className="pt-8">
        <h1 className="sr-only">События</h1>
        <EmptyState
          icon={<EyeOff strokeWidth={1.75} />}
          title="В тихом режиме афиша скрыта"
          description="Поддержка, дневник и «Срочно» остаются на месте. Вернуть афишу можно в профиле."
          action={
            <ButtonLink href="/podderzhka" variant="secondary">
              Куда обратиться
            </ButtonLink>
          }
        />
      </div>
    )
  }

  const filters = parseEventParams(await props.searchParams)
  const all = await listUpcomingEvents({ stage: session?.stage ?? null })
  const list = all.filter((e) => matchesEventFilters(e, filters))
  const groups = groupByPeriod(list, eventsToday())
  const types = Array.from(new Set(all.map((e) => e.type)))
  const filtered = hasActiveEventFilters(filters)

  const today = eventsToday()
  const seenDays = new Set<string>()

  return (
    <div data-wide className="flex flex-col gap-6 lg:gap-8">
      <ScreenTitle
        title="События"
        lead={
          session?.stage === 'postpartum'
            ? 'Встречи, лекции и вебинары для первых месяцев с ребёнком. Записаться можно в пару нажатий.'
            : 'Лекции в консультациях, курсы в роддомах, мастер-классы и форум. Записаться можно в пару нажатий.'
        }
      />

      <EventFilters filters={filters} types={types} />

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-4 lg:sticky lg:top-8 lg:order-2">
          <div className="rounded-lg bg-surface p-4 lg:p-5">
            <EventCalendar days={list.map((e) => e.day)} today={today} />
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:order-1">
          <p className="text-body-sm text-ink-muted tabular-nums" aria-live="polite">
            {filtered ? 'Нашли ' : 'Впереди '}
            {list.length} {plural(list.length, ['мероприятие', 'мероприятия', 'мероприятий'])}
          </p>

          {groups.length ? (
            <div
              key={eventsHref(filters)}
              className="flex flex-col gap-6 motion-safe:animate-fade-in"
            >
              {groups.map((g, gi) => (
                <section
                  key={g.title}
                  aria-labelledby={`events-g${gi}`}
                  className="flex flex-col gap-3"
                >
                  <SectionTitle id={`events-g${gi}`}>{g.title}</SectionTitle>
                  <ul className="overflow-hidden rounded-lg bg-surface">
                    {g.items.map((e) => {
                      const anchor = !seenDays.has(e.day)
                      seenDays.add(e.day)
                      return <EventRow key={e.id} event={e} anchor={anchor} />
                    })}
                  </ul>
                </section>
              ))}
            </div>
          ) : filtered ? (
            <EmptyState
              icon={<CalendarX strokeWidth={1.75} />}
              title="В эти даты ничего не нашли"
              description="Посмотрите все события, возможно, подойдёт другое."
              action={
                <ButtonLink href="/sobytiya" variant="secondary">
                  Все события
                </ButtonLink>
              }
            />
          ) : (
            <EmptyState
              icon={<CalendarX strokeWidth={1.75} />}
              title="Ближайших мероприятий пока нет"
              description="Редакция добавляет лекции и курсы, как только роддома и консультации их объявляют. Загляните позже."
              action={
                <ButtonLink href="/roddoma" variant="secondary">
                  Экскурсии в роддома
                </ButtonLink>
              }
            />
          )}

          <p className="text-caption text-ink-muted">
            Экскурсии в роддома записываются в карточке каждого роддома.
          </p>
        </div>
      </div>
    </div>
  )
}
