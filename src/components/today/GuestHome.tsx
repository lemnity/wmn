import { HeartHandshake, Luggage, Search, TriangleAlert } from 'lucide-react'

import type { EventView } from '@/data/events'
import { plural } from '@/data/labels'
import type { ListingListItem } from '@/data/listings'
import type { SpecialistListItem } from '@/data/specialists'
import type { MaternityView } from '@/data/types'
import type { WashTimeline } from '@/lib/homeCharts'

import { DaysPanel, TimelinePanel } from '../home/HomeCards'
import { ListingGallery } from '../listings/ListingCards'
import { SpecialistGallery } from '../specialists/SpecialistGallery'
import { ButtonLink } from '../ui/Button'
import { Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { GuestJourney } from './Journey'

export type GuestHomeData = {
  /** `YYYY-MM-DD` по Челябинску — для «через 3 дня» в ленте событий. */
  today: string
  maternities: MaternityView[]
  /** Ближайшие события (2–3 штуки) и их общее число. */
  events: EventView[]
  eventsCount: number
  bagCount: number
  /** Случайные специалисты для галереи — перемешаны на сервере. */
  specialists: SpecialistListItem[]
  /** Свежие опубликованные объявления для ленты; пусто — блока нет. */
  listings: ListingListItem[]
  /** Всего опубликованных объявлений и специалистов — для ПК (GuestBento → HomeDirectory). */
  listingsCount: number
  specialistsCount: number
  /** Сколько дней назад роддома обновляли данные (самая свежая правка); null — нет данных. */
  freshDays: number | null
  /** Таймлайн санитарных дней на ближайшие 3 месяца (home.md 10.1). */
  timeline: WashTimeline
}

/** «Данные роддомов обновлены сегодня / вчера / 5 дней назад». */
export function freshNote(days: number | null): string | undefined {
  if (days === null) return undefined
  const when =
    days === 0
      ? 'сегодня'
      : days === 1
        ? 'вчера'
        : `${days} ${plural(days, ['день', 'дня', 'дней'])} назад`
  return `Данные роддомов обновлены ${when}, их вносят сотрудники роддомов`
}

/** Заголовок и подзаголовок гостевой главной — общие для мобильной и ПК. */
export const GUEST_TITLE = 'Рядом на всём пути'
export const GUEST_LEAD =
  'Роддома Челябинска и области из первых рук, ваша неделя и куда обратиться за помощью.'
export const PODBOR_NOTE = 'Пять вопросов, без регистрации. Учтём санитарные дни.'

/**
 * Главная для гостя на телефоне (art-direction-v4). Порядок — от главного действия к приглашению войти:
 * 1) заголовок и «Подобрать роддом» — единственная залитая кнопка экрана;
 * 2) кто принимает сегодня (таймлайн санитарных дней) и свежесть данных роддомов;
 * 3) ближайшие события; 4) безопасность и подготовка; 5) специалисты и объявления;
 * 6) «Ваш путь по неделям» — в конце, с контурной кнопкой, чтобы не спорить с подбором.
 * Данные — из БД (src/data/home.ts). ПК-версия — GuestBento.
 */
export function GuestHome(data: GuestHomeData) {
  const { events, eventsCount, bagCount, specialists, listings, timeline, today } = data
  const note = freshNote(data.freshDays)

  return (
    <div className="flex flex-col">
      <HeroHeader className="pb-16">
        <div className="flex flex-col items-start gap-3 pt-4">
          <h1 className="font-display text-display font-semibold tracking-[-0.02em] text-balance">
            {GUEST_TITLE}
          </h1>
          <p className="max-w-[36ch] text-body text-on-hero-muted">{GUEST_LEAD}</p>
        </div>
        <ButtonLink
          href="/podbor"
          size="lg"
          fullWidth
          className="mt-6"
          icon={<Search aria-hidden="true" strokeWidth={2} />}
        >
          Подобрать роддом
        </ButtonLink>
        <p className="mt-2 text-center text-caption text-on-hero-muted">{PODBOR_NOTE}</p>
      </HeroHeader>

      <Curtain className="gap-8">
        {/* Таймлайн санитарных дней: кто принимает сейчас и кто закроется; под ним — свежесть данных */}
        <div className="flex flex-col gap-3">
          <TimelinePanel timeline={timeline} frame="card" />
          {note ? <p className="text-caption text-ink-muted">{note}</p> : null}
        </div>

        <DaysPanel
          events={events}
          today={today}
          allCount={eventsCount}
          frame="plain"
          title="Ближайшие события"
        />

        {/* Заголовок — как у соседних блоков (Gilroy, без отступа), а не мелкая подпись группы настроек */}
        <section aria-labelledby="guest-safety" className="flex flex-col gap-2">
          <h2
            id="guest-safety"
            className="font-display text-title-sm font-semibold tracking-[-0.01em] text-ink"
          >
            Безопасность и подготовка
          </h2>
          <ListGroup>
            <ListRow
              href="/flagi"
              icon={<TriangleAlert strokeWidth={1.75} />}
              iconTone="urgent"
              label="Красные флаги"
              description="Когда звонить 103, не дожидаясь приёма"
            />
            <ListRow
              href="/sumka"
              icon={<Luggage strokeWidth={1.75} />}
              label="Сумка в роддом"
              description={
                bagCount
                  ? `Чек-лист на ${bagCount} ${plural(bagCount, ['вещь', 'вещи', 'вещей'])}`
                  : 'Чек-лист вещей'
              }
            />
            <ListRow
              href="/podderzhka"
              icon={<HeartHandshake strokeWidth={1.75} />}
              label="Куда обратиться"
              description="Психологи, НКО, телефоны доверия"
            />
          </ListGroup>
        </section>

        <SpecialistGallery specialists={specialists} />

        <ListingGallery listings={listings} />

        {/* Приглашение войти: кнопка контурная — главное действие экрана остаётся за подбором */}
        <GuestJourney frame="card" action="secondary" />
      </Curtain>
    </div>
  )
}
