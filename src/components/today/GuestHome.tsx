import { CalendarDays, HeartHandshake, Luggage, Search, TriangleAlert } from 'lucide-react'
import Link from 'next/link'

import type { EventView } from '@/data/events'
import { plural } from '@/data/labels'
import type { ListingListItem } from '@/data/listings'
import type { SpecialistListItem } from '@/data/specialists'
import type { MaternityView } from '@/data/types'
import type { WashTimeline } from '@/lib/homeCharts'

import { TimelinePanel } from '../home/HomeCards'
import { HomeFacts, type HomeFact } from '../home/HomeFacts'
import { BrandMark } from '../shell/Logo'
import { ListingGallery } from '../listings/ListingCards'
import { SpecialistGallery } from '../specialists/SpecialistGallery'
import { ButtonLink } from '../ui/Button'
import { Curtain, HeroHeader } from '../ui/HeroHeader'
import { IconBadge } from '../ui/IconBadge'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { EventsGroup } from './HomeEvents'

export type GuestHomeData = {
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
  /** Таймлайн моек на ближайшие 3 месяца (home.md 10.1). */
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
  return `Данные роддомов обновлены ${when} — их правят сотрудники роддомов`
}

/**
 * Главная для гостя (home.md 4, 10): герой с живыми фактами, «Ваша неделя» первой в шторке,
 * таймлайн моек (кто принимает), события с «листком» даты, ленты, безопасность, тихие ссылки.
 * Данные — из БД (src/data/home.ts). ПК-версия — GuestBento.
 */
export function GuestHome(data: GuestHomeData) {
  const { events, bagCount, specialists, listings, timeline } = data

  return (
    <div className="flex flex-col">
      <HeroHeader className="pb-10">
        <div className="flex flex-col items-start gap-3 pt-4">
          <BrandMark className="size-14 text-brand-mark in-[.quiet]:hidden" strokeWidth={2.6} />
          <h1 className="text-[1.75rem] leading-[2.125rem] font-bold tracking-[-0.01em] text-balance">
            Всё важное — рядом
          </h1>
          <p className="max-w-[34ch] text-body text-on-hero-muted">
            Роддома Челябинска и области из первых рук, ваша неделя и поддержка в одном месте
          </p>
        </div>
        <ButtonLink
          href="/podbor"
          variant="inverse"
          size="lg"
          fullWidth
          className="mt-6"
          icon={<Search aria-hidden="true" className="size-5" strokeWidth={2} />}
        >
          Подобрать роддом за минуту
        </ButtonLink>
        <p className="mt-2 text-center text-caption text-on-hero-muted">
          Без регистрации · 5 вопросов
        </p>
        <HomeFacts
          facts={guestFacts(data)}
          note={freshNote(data.freshDays)}
          tone="onHero"
          className="mt-6"
        />
      </HeroHeader>

      <Curtain>
        <section
          aria-labelledby="week-title"
          className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 shadow-xs"
        >
          <div className="flex items-center gap-3">
            <IconBadge icon={CalendarDays} />
            <h2 id="week-title" className="text-title-sm font-bold text-ink">
              Ваша неделя
            </h2>
          </div>
          <p className="text-body text-ink-muted">
            Укажите дату — покажем путь до ПДР, дела на сегодня и предупредим, если ваш роддом
            закроется на мойку. Дневник бесплатный.
          </p>
          <ButtonLink href="/vhod?next=/" variant="secondary" fullWidth>
            Войти по email или VK ID
          </ButtonLink>
        </section>

        {/* Таймлайн моек вместо списка роддомов: кто принимает сейчас и кто закроется (home.md 10.1) */}
        <TimelinePanel timeline={timeline} frame="card" />

        <EventsGroup title="Ближайшие события" events={events} />

        <SpecialistGallery specialists={specialists} />

        <ListingGallery listings={listings} />

        <ListGroup aria-label="Безопасность и подготовка">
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
                ? `Чек-лист: ${bagCount} ${plural(bagCount, ['вещь', 'вещи', 'вещей'])}`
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

        <div className="flex flex-col gap-1 px-4">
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
