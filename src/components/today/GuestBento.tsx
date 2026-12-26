import {
  Building2,
  Clapperboard,
  HeartHandshake,
  Luggage,
  Newspaper,
  TriangleAlert,
} from 'lucide-react'

import { plural } from '@/data/labels'

import { DaysPanel, TimelinePanel } from '../home/HomeCards'
import { HomeDirectory } from '../home/HomeDirectory'
import { HomeLinks } from '../home/HomeLinks'
import { PodborMap } from '../home/PodborMap'
import { ListingGallery } from '../listings/ListingCards'
import { SpecialistGallery } from '../specialists/SpecialistGallery'
import { BentoCard, BentoGrid, BentoPanel } from '../ui/Bento'
import { GUEST_LEAD, GUEST_TITLE, PODBOR_NOTE, type GuestHomeData } from './GuestHome'
import { GuestJourney } from './Journey'

/**
 * Гостевая главная на ПК (lg+), art-direction-v4. Ряды без дыр в 2 и 4 колонки:
 * [сливовый «Ваш путь» на два ряда | подбор / разделы под ним] — высота пути равна правой колонке →
 * справочник full (плитки 2×2) → таймлайн full → события wide + безопасность wide → ленты full.
 * Мобильная главная — GuestHome; данные общие (getGuestHomeData).
 */
export function GuestBento(data: GuestHomeData) {
  const { events, eventsCount, bagCount, specialists, listings, timeline, today } = data

  return (
    <div data-wide className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="font-display text-display-lg font-semibold text-ink xl:text-[3.5rem] xl:leading-none">
          {GUEST_TITLE}
        </h1>
        <p className="max-w-[56ch] text-body text-ink-muted">{GUEST_LEAD}</p>
      </header>

      <BentoGrid>
        {/* Первый ряд: слева «Ваш путь» (feature, своя высота), справа колонка подбор + разделы.
            На lg (2 колонки) — по колонке, на xl (4) — по две. */}
        <GuestJourney frame="bento" className="lg:col-span-1 xl:col-span-2" />

        {/* Правая колонка: подбор тянется (flex-1), разделы снизу. Высоту ряда задаёт «Ваш путь» —
            колонка его не растягивает, а заполняет: верх и низ совпадают. */}
        <div className="col-span-2 flex flex-col gap-3 lg:col-span-1 lg:row-span-2 lg:gap-6 xl:col-span-2 2xl:gap-8">
          <BentoCard
            href="/podbor"
            size="wide"
            tone="accent"
            title="Подобрать роддом"
            subtitle={PODBOR_NOTE}
            action="Начать подбор"
            className="min-h-64 flex-1"
            glass
            backdrop={<PodborMap fill />}
          />

          <HomeLinks
            size="wide"
            layout="rows"
            glow
            label="Разделы"
            links={[
              {
                href: '/roddoma',
                icon: <Building2 strokeWidth={1.75} />,
                title: 'Все роддома',
                subtitle: 'Видео изнутри, экскурсии, санитарные дни',
              },
              {
                href: '/kurs',
                icon: <Clapperboard strokeWidth={1.75} />,
                title: 'Видеокурс и подкасты',
                subtitle: 'Подготовка к родам дома',
              },
              ...(listings.length
                ? []
                : [
                    {
                      href: '/obyavleniya',
                      icon: <Newspaper strokeWidth={1.75} />,
                      title: 'Доска объявлений',
                      subtitle: 'Отдам, нужно, обмен',
                    },
                  ]),
            ]}
          />
        </div>

        <HomeDirectory
          lanes={timeline.lanes}
          today={today}
          eventsCount={eventsCount}
          listingsCount={data.listingsCount}
          specialistsCount={data.specialistsCount}
          freshDays={data.freshDays}
        />

        <TimelinePanel timeline={timeline} frame="bento" />

        <DaysPanel
          events={events}
          today={today}
          allCount={eventsCount}
          frame="bento"
          title="Ближайшие события"
        />
        <HomeLinks
          size="wide"
          layout="rows"
          title="Безопасность и подготовка"
          label="Безопасность и подготовка"
          links={[
            {
              href: '/flagi',
              icon: <TriangleAlert strokeWidth={1.75} />,
              iconTone: 'urgent',
              title: 'Красные флаги',
              subtitle: 'Когда звонить 103, не дожидаясь приёма',
            },
            {
              href: '/sumka',
              icon: <Luggage strokeWidth={1.75} />,
              title: 'Сумка в роддом',
              subtitle: bagCount
                ? `Чек-лист на ${bagCount} ${plural(bagCount, ['вещь', 'вещи', 'вещей'])}`
                : 'Чек-лист вещей',
            },
            {
              href: '/podderzhka',
              icon: <HeartHandshake strokeWidth={1.75} />,
              iconTone: 'secondary',
              title: 'Куда обратиться',
              subtitle: 'Психологи, НКО и телефоны доверия Челябинска',
            },
          ]}
        />

        {specialists.length ? (
          <BentoPanel size="full" className="min-h-0">
            <SpecialistGallery specialists={specialists} />
          </BentoPanel>
        ) : null}

        {listings.length ? (
          <BentoPanel size="full" className="min-h-0">
            <ListingGallery listings={listings} />
          </BentoPanel>
        ) : null}
      </BentoGrid>

      <p className="text-caption text-ink-muted">
        Информация справочная и не заменяет консультацию врача.
      </p>
    </div>
  )
}
