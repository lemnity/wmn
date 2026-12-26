import {
  Building2,
  CalendarDays,
  CalendarHeart,
  ChevronRight,
  Clapperboard,
  HeartHandshake,
  Luggage,
  Newspaper,
  Search,
  TriangleAlert,
} from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'

import { plural } from '@/data/labels'

import { HomeFacts } from '../home/HomeFacts'
import { TimelinePanel } from '../home/HomeCards'
import { ListingGallery } from '../listings/ListingCards'
import { SpecialistGallery } from '../specialists/SpecialistGallery'
import { BentoCard, BentoGrid, BentoIcon, BentoPanel } from '../ui/Bento'
import { guestFacts, freshNote, type GuestHomeData } from './GuestHome'
import { EventLinks } from './HomeEvents'

/**
 * Гостевая главная на ПК (lg+), home.md 10: заголовок и живые факты, таймлайн моек во всю ширину
 * (главное преимущество сервиса), два входа, события листками-датами, ленты специалистов и объявлений.
 * Ряды собраны без дыр в 2 и 4 колонки: wide+wide | full | wide+square+square | full | full | wide+square+square.
 * Мобильная главная — GuestHome; данные общие (getGuestHomeData).
 */
export function GuestBento(data: GuestHomeData) {
  const { events, eventsCount, bagCount, specialists, listings, timeline } = data
  const eventsId = useId()

  return (
    <div data-wide className="flex flex-col gap-8">
      <header className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="text-[2rem] leading-tight font-bold tracking-[-0.02em] text-ink xl:text-[2.5rem]">
            Всё важное — рядом
          </h1>
          <p className="max-w-[52ch] text-body text-ink-muted">
            Дни мойки, экскурсии и видео изнутри присылают сами роддома. Смотреть можно без
            регистрации.
          </p>
        </div>
        {/* Факты — в колонках бенто: те же 4 колонки и отступы, края совпадают с карточками ниже */}
        <HomeFacts
          facts={guestFacts(data)}
          note={freshNote(data.freshDays)}
          listClassName="lg:gap-6 2xl:gap-8"
        />
      </header>

      <BentoGrid>
        {/* Два входа — первыми и невысокими: главное действие не уходит под сгиб */}
        <BentoCard
          href="/podbor"
          size="wide"
          tone="accent"
          icon={<Search strokeWidth={1.75} />}
          title="Подобрать роддом за минуту"
          subtitle="Без регистрации · 5 вопросов · учтём мойки"
          action="Начать"
          className="min-h-0"
        />
        <BentoCard
          href="/vhod"
          size="wide"
          tone="dark"
          icon={<CalendarDays strokeWidth={1.75} />}
          title="Ваша неделя"
          subtitle="Укажите дату — покажем путь до ПДР, дела на сегодня и вашу дату на таймлайне моек. Дневник бесплатный."
          action="Войти"
          className="min-h-0"
        />

        <TimelinePanel timeline={timeline} frame="bento" />

        <BentoPanel size="wide" labelledBy={eventsId}>
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <BentoIcon icon={<CalendarHeart strokeWidth={1.75} />} />
                <h2 id={eventsId} className="text-body font-semibold">
                  Ближайшие события
                </h2>
              </div>
              <Link
                href="/sobytiya"
                className="-my-2 inline-flex min-h-tap items-center gap-0.5 text-body-sm font-medium text-accent hover:underline hover:underline-offset-4"
              >
                {eventsCount > events.length ? `Все ${eventsCount}` : 'События'}
                <ChevronRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
            {events.length ? (
              <EventLinks events={events} />
            ) : (
              <p className="text-body-sm text-ink-muted">Скоро новые даты.</p>
            )}
          </div>
        </BentoPanel>
        <BentoCard
          href="/flagi"
          icon={<TriangleAlert strokeWidth={1.75} />}
          iconTone="urgent"
          title="Красные флаги"
          subtitle="Когда звонить 103, не дожидаясь приёма"
        />
        <BentoCard
          href="/sumka"
          icon={<Luggage strokeWidth={1.75} />}
          title="Сумка в роддом"
          subtitle={
            bagCount
              ? `${plural(bagCount, ['вещь', 'вещи', 'вещей'])} в чек-листе`
              : 'Чек-лист вещей'
          }
        >
          {bagCount ? (
            <span className="text-[2.5rem] leading-none font-bold tracking-[-0.02em] text-ink">
              {bagCount}
            </span>
          ) : null}
        </BentoCard>

        {specialists.length ? (
          <BentoPanel size="full" className="min-h-0">
            <SpecialistGallery specialists={specialists} />
          </BentoPanel>
        ) : null}

        {listings.length ? (
          <BentoPanel size="full" className="min-h-0">
            <ListingGallery listings={listings} />
          </BentoPanel>
        ) : (
          <BentoCard
            href="/obyavleniya"
            size="full"
            icon={<Newspaper strokeWidth={1.75} />}
            title="Доска объявлений"
            subtitle="Отдам, нужно, обмен — от мам Челябинска"
          />
        )}

        {/* Последний ряд: wide + square + square — без пустой плашки во всю ширину */}
        <BentoCard
          href="/podderzhka"
          size="wide"
          tone="blue"
          icon={<HeartHandshake strokeWidth={1.75} />}
          iconTone="secondary"
          title="Куда обратиться за поддержкой"
          subtitle="Психологи, НКО и телефоны доверия Челябинска"
        />
        <BentoCard
          href="/kurs"
          icon={<Clapperboard strokeWidth={1.75} />}
          title="Видеокурс и подкасты"
          subtitle="Подготовка к родам дома"
        />
        <BentoCard
          href="/roddoma"
          icon={<Building2 strokeWidth={1.75} />}
          title="Все роддома"
          subtitle="Видео изнутри, экскурсии, мойки"
        />
      </BentoGrid>

      <p className="text-caption text-ink-muted">
        Информация справочная и не заменяет консультацию врача.
      </p>
    </div>
  )
}
