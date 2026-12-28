import { Check, Info, MapPin, Phone } from 'lucide-react'
import Link from 'next/link'

import type { WashingWarning } from '@/data/today'
import { todayLocalDay } from '@/data/dates'
import type { MaternityDetailView, StaffView } from '@/data/types'

import { DateTimeline } from '../catalog/DateTimeline'
import { MakeMineButton } from '../catalog/MakeMineButton'
import { SectionTitle } from '../catalog/ScreenTitle'
import { StaffStrip } from '../catalog/StaffStrip'
import { VideoEmbed } from '../catalog/VideoEmbed'
import { Photo } from '../editorial/Photo'
import { formatDateTime, formatDay, formatRange, type Maternity } from '../mock'
import { telHref } from '../shell/phone'
import { WashingNotice } from '../today/WashingNotice'
import { ButtonLink } from '../ui/Button'
import { List, ListItem } from '../ui/ListItem'

/** Сотрудники для превью в /kit, пока у мока нет своих данных. */
const mockStaff: StaffView[] = [
  { name: 'Елена Викторовна', position: 'Заведующая родильным отделением' },
  { name: 'Ирина Сергеевна', position: 'Старшая акушерка' },
  { name: 'Наталья Олеговна', position: 'Неонатолог' },
]

/** Полный набор условий, чтобы было видно и то, чего роддом не указал. */
const ALL_SERVICES = [
  'Партнёрские роды',
  'Совместное пребывание',
  'Семейная палата',
  'Роды по ОМС без направления',
  'Платные роды по контракту',
  'Эпидуральная анестезия',
  'Вертикальные роды',
  'Реанимация новорождённых',
]

function isDetail(m: Maternity | MaternityDetailView): m is MaternityDetailView {
  return 'staff' in m && 'excursions' in m
}

function seatsText(n: number | undefined, capacity?: number): string {
  if (n === undefined) return capacity ? `группа до ${capacity} человек` : ''
  if (n === 0) return 'мест нет'
  const m10 = n % 10
  const m100 = n % 100
  const word =
    m10 === 1 && m100 !== 11
      ? 'место'
      : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)
        ? 'места'
        : 'мест'
  return `осталось ${n} ${word}`
}

/**
 * Карточка роддома — screens.md 3.4. Только компоненты кита и семантические токены:
 * внешний вид задаёт дизайн-система (src/components/ui, styles.css).
 *
 * Принимает и моковый Maternity (превью в /kit), и MaternityDetailView из src/data —
 * тогда показывает реальные видео, экскурсии, сотрудников и свежесть данных.
 */
export function MaternityDetail({
  maternity,
  washingWarning,
}: {
  maternity: Maternity | MaternityDetailView
  /** Это её роддом и санитарные дни рядом с её ПДР — личное предупреждение с альтернативами. */
  washingWarning?: WashingWarning | null
}) {
  const detail = isDetail(maternity) ? maternity : null
  const washingNow = detail?.washingNow
  const phone = detail?.emergencyPhone ?? maternity.phones[0]?.value
  const staff = detail ? detail.staff : mockStaff
  const excursions = detail
    ? detail.excursions
    : maternity.nextExcursionAt
      ? [
          {
            id: 'mock',
            startsAt: maternity.nextExcursionAt,
            capacity: 12,
            seatsLeft: 6,
            note: undefined,
          },
        ]
      : []
  const showVideo = detail ? Boolean(detail.video) : maternity.hasVideo
  const fullAddress = maternity.address.includes(maternity.city)
    ? maternity.address
    : `${maternity.city}, ${maternity.address}`
  const routeHref = `https://yandex.ru/maps/?text=${encodeURIComponent(fullAddress)}`
  const signUpHref = `/login?next=${encodeURIComponent(`/roddoma/${maternity.slug}/ekskursiya`)}`
  const [first, ...more] = excursions
  const services = detail
    ? Array.from(new Set([...maternity.services, ...ALL_SERVICES]))
    : maternity.services

  const today = todayLocalDay()
  const washPeriods = detail ? detail.upcomingWashing : maternity.washingPeriods
  const timelineDays = 90
  const washWords = washPeriods
    .slice(0, 2)
    .map((p) => formatRange(p.startsAt, p.endsAt))
    .join(' и ')
  const excursionDays = excursions.map((e) => formatDay(e.startsAt))
  const timelineLabel = [
    washWords
      ? `Санитарные дни ${washWords}.`
      : `В ближайшие ${timelineDays} дней санитарных дней нет.`,
    excursionDays.length ? `Экскурсии: ${excursionDays.join(', ')}.` : 'Дат экскурсий пока нет.',
  ].join(' ')

  return (
    <article className="flex flex-col gap-8 lg:gap-10">
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <Photo
          ratio="16/9"
          alt={`${maternity.shortName}: главный вход`}
          caption="Фото появится после съёмки командой проекта."
          className="lg:order-2"
        />

        <div className="flex flex-col gap-6 lg:order-1">
          <header className="flex flex-col gap-2">
            <h1 className="font-display text-title font-semibold tracking-[-0.02em] text-balance text-ink sm:text-display">
              {maternity.name}
            </h1>
            <p className="text-body-sm text-ink-muted">{maternity.district}</p>
            <p className="flex items-start gap-2 text-body-sm text-ink">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-accent"
                strokeWidth={1.75}
              />
              {fullAddress}
            </p>
            {detail?.isStale ? (
              <p className="flex items-start gap-2 text-caption text-ink">
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
                <span>
                  Данные обновлены больше месяца назад, {formatDay(maternity.contentUpdatedAt)}.
                  Уточните по телефону.
                </span>
              </p>
            ) : (
              <p className="text-caption text-ink-muted tabular-nums">
                Данные обновлены {formatDay(maternity.contentUpdatedAt)}
              </p>
            )}
          </header>

          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              {phone ? (
                <ButtonLink
                  href={telHref(phone)}
                  variant="secondary"
                  icon={<Phone aria-hidden="true" className="size-5" strokeWidth={1.75} />}
                >
                  Позвонить
                </ButtonLink>
              ) : null}
              <ButtonLink
                href={routeHref}
                variant="secondary"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Маршрут в Яндекс Картах"
                icon={<MapPin aria-hidden="true" className="size-5" strokeWidth={1.75} />}
                className={phone ? undefined : 'col-span-2'}
              >
                Маршрут
              </ButtonLink>
            </div>
            <MakeMineButton
              phone={phone}
              name={maternity.shortName}
              slug={maternity.slug}
              variant="ghost"
            />
          </div>
        </div>
      </div>

      {washingWarning ? <WashingNotice washing={washingWarning} /> : null}

      <div className="flex flex-col gap-4 lg:gap-6">
        <section
          aria-labelledby="m-calendar"
          className="flex flex-col gap-4 rounded-lg bg-surface p-5 lg:p-6"
        >
          <SectionTitle id="m-calendar" className="mb-0">
            Ближайшие три месяца
          </SectionTitle>
          <DateTimeline
            start={today}
            days={timelineDays}
            periods={washPeriods.map((p) => ({ start: p.startsAt, end: p.endsAt }))}
            points={excursions.map((e) => ({ at: e.startsAt }))}
            label={timelineLabel}
          />
          <ul className="flex flex-col gap-3 text-body-sm lg:grid lg:grid-cols-2 lg:gap-6">
            <li className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2.5 w-5 shrink-0 rounded-pill bg-viz-4"
              />
              <span>
                {washingNow ? (
                  <span className="font-semibold">Санитарные дни до {formatDay(washingNow.endsAt)}</span>
                ) : washWords ? (
                  <span className="font-semibold">Санитарные дни {washWords}</span>
                ) : (
                  <span className="font-semibold">Санитарных дней в эти месяцы нет</span>
                )}
                {washWords ? (
                  <span className="block text-ink-muted">
                    Роддом закрывают на плановую санобработку, роды в это время не принимают — вас направят
                    в другой. Это нормально.
                  </span>
                ) : null}
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-1 size-3 shrink-0 translate-x-1 rounded-pill bg-viz-1"
              />
              <span className="ml-2">
                <span className="font-semibold">
                  {excursionDays.length
                    ? `${excursionDays.length > 1 ? 'Экскурсии' : 'Экскурсия'} ${excursionDays.join(', ')}`
                    : 'Дат экскурсий пока нет'}
                </span>
                {!excursionDays.length ? (
                  <span className="block text-ink-muted">
                    Роддом обычно публикует их за 2–3 недели.
                  </span>
                ) : null}
              </span>
            </li>
          </ul>
        </section>

        <section
          aria-labelledby="m-exc"
          className="grid gap-4 rounded-xl bg-inverse p-5 text-on-inverse lg:grid-cols-2 lg:gap-x-10 lg:p-8"
        >
          <h2 id="m-exc" className="text-body-sm font-semibold text-on-inverse-muted lg:col-span-2">
            {first ? 'Ближайшая экскурсия' : 'Экскурсии'}
          </h2>
          {first ? (
            <>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <p className="font-display text-display font-semibold tabular-nums">
                    {formatDay(first.startsAt)}
                  </p>
                  <p className="text-body-sm text-on-inverse-muted tabular-nums">
                    {[first.startsAt.slice(11, 16), seatsText(first.seatsLeft, first.capacity)]
                      .filter(Boolean)
                      .map((t, i) => (
                        <span key={i} className="block">
                          {i === 0 ? `Начало в ${t}` : t[0].toUpperCase() + t.slice(1)}
                        </span>
                      ))}
                  </p>
                  {first.note ? <p className="mt-2 text-body-sm">{first.note}</p> : null}
                </div>
                <Link
                  href={signUpHref}
                  className="inline-flex min-h-tap-lg w-full items-center justify-center rounded-pill bg-on-inverse-accent px-7 text-body font-semibold text-inverse transition-colors duration-200 ease-calm hover:bg-on-inverse focus-visible:outline-on-inverse-accent motion-safe:active:scale-[0.97]"
                >
                  Записаться на экскурсию
                </Link>
                <p className="text-caption text-on-inverse-muted">
                  Нужен вход по email, это минута.
                </p>
              </div>
              {more.length ? (
                <div className="flex flex-col self-start border-t border-on-inverse/15 pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                  <p
                    id="m-exc-more"
                    className="pb-1 text-body-sm font-semibold text-on-inverse-muted"
                  >
                    Другие даты
                  </p>
                  <ul aria-labelledby="m-exc-more" className="flex flex-col">
                    {more.map((e) => (
                      <li
                        key={e.id}
                        className="flex items-baseline justify-between gap-3 py-1.5 text-body-sm"
                      >
                        <span className="tabular-nums">{formatDateTime(e.startsAt)}</span>
                        <span className="text-on-inverse-muted">
                          {seatsText(e.seatsLeft, e.capacity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          ) : (
            <p className="text-body-sm text-on-inverse-muted">
              Ближайших дат пока нет. Роддом обычно публикует их за 2–3 недели.
            </p>
          )}
        </section>
      </div>

      {showVideo ? (
        <section aria-labelledby="m-video" className="lg:max-w-[48rem]">
          <SectionTitle id="m-video">Изнутри</SectionTitle>
          {detail?.video ? (
            <VideoEmbed video={detail.video} title={maternity.name} />
          ) : (
            <Photo ratio="16/9" alt="Видеоэкскурсия: родзал, палата, душ" />
          )}
          <p className="mt-2 text-caption text-ink-muted">Видео без автозапуска</p>
        </section>
      ) : null}

      {staff.length ? (
        <section aria-labelledby="m-staff">
          <SectionTitle id="m-staff">Кто вас встретит</SectionTitle>
          <StaffStrip staff={staff} />
        </section>
      ) : null}

      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <section aria-labelledby="m-services">
          <SectionTitle id="m-services">Условия</SectionTitle>
          <ul className="overflow-hidden rounded-lg bg-surface">
            {services.map((s) => {
              const has = maternity.services.includes(s)
              return (
                <li
                  key={s}
                  className="relative flex min-h-tap items-center gap-3 px-4 py-2.5 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-12 not-first:before:h-px not-first:before:bg-line"
                >
                  {has ? (
                    <span
                      aria-hidden="true"
                      className="inline-grid size-6 shrink-0 place-items-center rounded-pill bg-accent-soft text-accent-ink"
                    >
                      <Check className="size-4" strokeWidth={2.25} />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="inline-grid size-6 shrink-0 place-items-center"
                    >
                      <span className="size-1.5 rounded-pill bg-border/60" />
                    </span>
                  )}
                  <span
                    className={
                      has ? 'flex-1 text-body-sm text-ink' : 'flex-1 text-body-sm text-ink-muted'
                    }
                  >
                    {s}
                  </span>
                  <span className="sr-only">{has ? 'есть' : 'не указано'}</span>
                  {!has ? (
                    <span aria-hidden="true" className="text-caption text-ink-muted">
                      не указано
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </section>

        <section aria-labelledby="m-contacts">
          <SectionTitle id="m-contacts">Контакты</SectionTitle>
          {maternity.phones.length ? (
            <List aria-label="Телефоны">
              {maternity.phones.map((p) => (
                <ListItem
                  key={`${p.label}-${p.value}`}
                  href={telHref(p.value)}
                  leading={<Phone strokeWidth={1.75} />}
                  title={<span className="tabular-nums">{p.value}</span>}
                  description={p.label}
                />
              ))}
            </List>
          ) : (
            <p className="rounded-lg bg-surface-sunken p-4 text-body-sm text-ink-muted">
              Роддом пока не указал телефоны.
            </p>
          )}
          <p className="mt-3 text-caption text-ink-muted">
            Данные присылает роддом. Если что-то не совпадает, напишите нам: проверим за день.
          </p>
        </section>
      </div>
    </article>
  )
}
