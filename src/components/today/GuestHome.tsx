import { HeartHandshake, Luggage, Search, TriangleAlert } from 'lucide-react'
import Link from 'next/link'

import type { EventView } from '@/data/events'
import { plural } from '@/data/labels'
import type { ListingListItem } from '@/data/listings'
import type { SpecialistListItem } from '@/data/specialists'
import type { MaternityView } from '@/data/types'
import type { WashTimeline } from '@/lib/homeCharts'

import { DaysPanel, TimelinePanel } from '../home/HomeCards'
import { HomeFacts, type HomeFact } from '../home/HomeFacts'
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
  /** Всего опубликованных объявлений и специалистов — для строки фактов. */
  listingsCount: number
  specialistsCount: number
  /** Сколько дней назад роддома обновляли данные (самая свежая правка); null — нет данных. */
  freshDays: number | null
  /** Таймлайн санитарных дней на ближайшие 3 месяца (home.md 10.1). */
  timeline: WashTimeline
}

/** Живые факты для строки под заголовком: только из БД, нулевые HomeFacts скрывает. */
export function guestFacts(d: GuestHomeData): HomeFact[] {
  return [
    {
      value: d.maternities.length,
      label: plural(d.maternities.length, ['роддом', 'роддома', 'роддомов']),
      href: '/roddoma',
    },
    {
      value: d.eventsCount,
      label: plural(d.eventsCount, ['событие', 'события', 'событий']),
      href: '/sobytiya',
    },
    {
      value: d.listingsCount,
      label: plural(d.listingsCount, ['объявление', 'объявления', 'объявлений']),
      href: '/obyavleniya',
    },
    {
      value: d.specialistsCount,
      label: plural(d.specialistsCount, ['специалист', 'специалиста', 'специалистов']),
      href: '/specialisty',
    },
  ]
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
 * Главная для гостя на телефоне (art-direction-v4): крупный заголовок Gilroy и подбор роддома, сливовый
 * блок «Ваш путь по неделям» с тропинкой, живые факты, кто принимает сегодня (таймлайн санитарных дней),
 * лента ближайших событий, ленты специалистов и объявлений, безопасность строками.
 * Данные — из БД (src/data/home.ts). ПК-версия — GuestBento.
 */
export function GuestHome(data: GuestHomeData) {
  const { events, eventsCount, bagCount, specialists, listings, timeline, today } = data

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
        <div className="mt-8">
          <GuestJourney frame="card" />
        </div>
      </HeroHeader>

      <Curtain className="gap-8">
        <HomeFacts facts={guestFacts(data)} note={freshNote(data.freshDays)} />

        {/* Таймлайн санитарных дней вместо списка роддомов: кто принимает сейчас и кто закроется */}
        <TimelinePanel timeline={timeline} frame="card" />

        <DaysPanel
          events={events}
          today={today}
          allCount={eventsCount}
          frame="plain"
          title="Ближайшие события"
        />

        <SpecialistGallery specialists={specialists} />

        <ListingGallery listings={listings} />

        <ListGroup title="Безопасность и подготовка">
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

        <div className="flex flex-col gap-1 px-1">
          <nav aria-label="Ещё" className="flex flex-wrap gap-x-4">
            <Link
              href="/soglasiya"
              className="inline-flex min-h-tap items-center text-body-sm font-medium text-accent hover:underline hover:underline-offset-4"
            >
              Политика конфиденциальности
            </Link>
          </nav>
          <p className="text-caption text-ink-muted">
            Информация справочная и не заменяет консультацию врача.
          </p>
        </div>
      </Curtain>
    </div>
  )
}
