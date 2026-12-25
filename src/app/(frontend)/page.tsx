import {
  Building2,
  CalendarDays,
  Droplets,
  HeartHandshake,
  LogIn,
  Luggage,
  Newspaper,
  Search,
  Ticket,
  TriangleAlert,
} from 'lucide-react'

import {
  currentWashing,
  formatDateTime,
  formatDay,
  formatRange,
  isWashingNow,
  mockEvents,
  mockMaternities,
} from '@/components/mock'
import { ButtonLink } from '@/components/ui/Button'
import { Curtain, HeroHeader } from '@/components/ui/HeroHeader'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { StatTile, StatTiles } from '@/components/ui/StatTile'

/** Главная для гостя. Спецификация: docs/design/screens.md, 3.1; визуальный язык — раздел 1. */
export default function HomePage() {
  const washingNow = mockMaternities.find((m) => {
    const w = currentWashing(m)
    return w && isWashingNow(w)
  })
  const washingPeriod = washingNow ? currentWashing(washingNow) : undefined
  const washingCount = mockMaternities.filter((m) => currentWashing(m)).length

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col items-center gap-3 pt-4 text-center">
          <span
            aria-hidden="true"
            className="emoji inline-flex size-20 items-center justify-center rounded-pill border-4 border-on-hero bg-on-hero/20 text-[2.5rem]"
          >
            🏢
          </span>
          <h1 className="text-title font-bold text-balance">Роддома Челябинска из первых рук</h1>
          <p className="max-w-[30ch] text-body-sm text-on-hero-muted">
            Дни мойки, экскурсии и видео изнутри присылают сами роддома
          </p>
        </div>

        <StatTiles label="Коротко о данных">
          <StatTile emoji="🏢" value={mockMaternities.length} label="роддома" href="/roddoma" />
          <StatTile emoji="🫧" value={washingCount} label="на мойке" href="/roddoma" />
          <StatTile emoji="🎫" value={mockEvents.length} label="события" href="/sobytiya" />
          <StatTile emoji="🧳" value="30" label="вещей в сумку" href="/sumka" />
        </StatTiles>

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
      </HeroHeader>

      <Curtain>
        {washingNow && washingPeriod ? (
          <Notice tone="warning" title={`${washingNow.shortName}: мойка до ${formatDay(washingPeriod.endsAt)}`}>
            В эти дни роддом не принимает, вас направят в другой — это нормально.
          </Notice>
        ) : null}

        <ListGroup title="Роддома" footer="Данные обновляют сотрудники роддомов, дата правки — в карточке.">
          {mockMaternities.map((m) => {
            const w = currentWashing(m)
            return (
              <ListRow
                key={m.id}
                href={`/roddoma/${m.slug}`}
                icon={w ? <Droplets strokeWidth={1.75} /> : <Building2 strokeWidth={1.75} />}
                label={m.name}
                description={
                  w
                    ? isWashingNow(w)
                      ? `Мойка до ${formatDay(w.endsAt)}`
                      : `Мойка ${formatRange(w.startsAt, w.endsAt)}`
                    : `Принимает · ${m.district}`
                }
              />
            )
          })}
          <ListRow href="/roddoma" label="Все роддома" value={`${mockMaternities.length}`} />
        </ListGroup>

        <ListGroup title="Ближайшие события">
          {mockEvents.map((e) => (
            <ListRow
              key={e.id}
              href={`/sobytiya/${e.id}`}
              icon={e.kind === 'excursion' ? <Ticket strokeWidth={1.75} /> : <CalendarDays strokeWidth={1.75} />}
              label={e.title}
              description={`${formatDateTime(e.startsAt)} · ${e.price === 0 ? 'бесплатно' : `${e.price.toLocaleString('ru-RU')} ₽`}`}
            />
          ))}
        </ListGroup>

        <ListGroup title="Безопасность">
          <ListRow
            href="/flagi"
            icon={<TriangleAlert strokeWidth={1.75} />}
            iconTone="urgent"
            label="Красные флаги"
            description="Когда звонить 103, не дожидаясь приёма"
          />
          <ListRow
            href="/podderzhka"
            icon={<HeartHandshake strokeWidth={1.75} />}
            label="Куда обратиться"
            description="Психологи, НКО, телефоны доверия"
          />
        </ListGroup>

        <ListGroup title="Подготовка">
          <ListRow href="/sumka" icon={<Luggage strokeWidth={1.75} />} label="Сумка в роддом" />
          <ListRow href="/obyavleniya" icon={<Newspaper strokeWidth={1.75} />} label="Доска объявлений" />
        </ListGroup>

        <ListGroup
          title="Ваша неделя"
          footer="Укажите дату родов или дату рождения ребёнка — покажем дела на сегодня и предупредим о мойке вашего роддома. Дневник бесплатный."
        >
          <ListRow href="/vhod" icon={<LogIn strokeWidth={1.75} />} label="Войти по email или VK ID" />
        </ListGroup>

        <p className="px-4 text-center text-caption text-ink-muted">
          Информация справочная и не заменяет консультацию врача.
        </p>
      </Curtain>
    </div>
  )
}
