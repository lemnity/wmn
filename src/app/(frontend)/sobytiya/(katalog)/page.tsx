import { CalendarX, EyeOff } from 'lucide-react'
import type { Metadata } from 'next'

import { EventFilters } from '@/components/events/EventFilters'
import { EventRow } from '@/components/events/EventRow'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { eventsToday, listUpcomingEvents } from '@/data/events'
import { plural } from '@/data/labels'
import { getSession } from '@/data/session'
import { groupByPeriod, hasActiveEventFilters, matchesEventFilters, parseEventParams } from '@/lib/events'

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

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col gap-2 pt-2">
          <h1 className="text-display font-semibold text-balance">События</h1>
          <p className="text-body-sm text-on-hero-muted">
            {session?.stage === 'postpartum'
              ? 'Встречи, лекции и вебинары для первых месяцев с ребёнком. Записаться можно в пару нажатий.'
              : 'Лекции в консультациях, курсы в роддомах, мастер-классы и форум. Записаться можно в пару нажатий.'}
          </p>
        </div>
      </HeroHeader>

      <Curtain>
        <EventFilters filters={filters} types={types} />

        <p className="px-4 text-body-sm text-ink-muted tabular-nums" aria-live="polite">
          {list.length} {plural(list.length, ['мероприятие', 'мероприятия', 'мероприятий'])}
        </p>

        {groups.length ? (
          groups.map((g) => (
            <section key={g.title} aria-label={g.title} className="flex flex-col gap-2">
              <h2 className="px-4 text-body-sm font-semibold text-ink">{g.title}</h2>
              <ul className="overflow-hidden rounded-md bg-surface">
                {g.items.map((e) => (
                  <EventRow key={e.id} event={e} />
                ))}
              </ul>
            </section>
          ))
        ) : filtered ? (
          <EmptyState
            icon={<CalendarX strokeWidth={1.75} />}
            title="В эти даты ничего не нашли"
            description="Посмотрите все события — возможно, подойдёт другое."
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

        <p className="px-4 text-center text-caption text-ink-muted">
          Экскурсии в роддома — в карточке каждого роддома.
        </p>
      </Curtain>
    </div>
  )
}
