import { CalendarDays, CircleCheck, Info, MapPin, Minus, Phone } from 'lucide-react'

import type { WashingWarning } from '@/data/today'
import type { MaternityDetailView, StaffView } from '@/data/types'

import { MakeMineButton } from '../catalog/MakeMineButton'
import { SectionTitle } from '../catalog/ScreenTitle'
import { StaffStrip } from '../catalog/StaffStrip'
import { VideoEmbed } from '../catalog/VideoEmbed'
import { Photo } from '../editorial/Photo'
import { formatDateTime, formatDay, formatRange, type Maternity } from '../mock'
import { telHref } from '../shell/phone'
import { WashingNotice } from '../today/WashingNotice'
import { ButtonLink } from '../ui/Button'
import { Card } from '../ui/Card'
import { List, ListItem } from '../ui/ListItem'
import { Notice } from '../ui/Notice'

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
  /** Это её роддом и мойка рядом с её ПДР — личное предупреждение с альтернативами. */
  washingWarning?: WashingWarning | null
}) {
  const detail = isDetail(maternity) ? maternity : null
  const washing = detail ? detail.upcomingWashing[0] : maternity.washingPeriods[0]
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
  const signUpHref = `/vhod?next=${encodeURIComponent(`/roddoma/${maternity.slug}/ekskursiya`)}`
  const [first, ...more] = excursions
  const services = detail
    ? Array.from(new Set([...maternity.services, ...ALL_SERVICES]))
    : maternity.services

  return (
    <article className="flex flex-col gap-8">
      <Photo
        ratio="16/9"
        alt={`${maternity.shortName}: главный вход`}
        caption="Фото появится после съёмки командой проекта."
      />

      <header className="flex flex-col gap-2">
        <p className="text-caption font-medium text-ink-muted">{maternity.district}</p>
        <h1 className="text-display font-semibold text-balance text-ink">{maternity.name}</h1>
        <p className="flex items-start gap-2 text-body-sm text-ink-muted">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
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

      {washingWarning ? (
        <WashingNotice washing={washingWarning} />
      ) : washing ? (
        <Notice
          tone="warning"
          title={
            washingNow
              ? `Мойка до ${formatDay(washingNow.endsAt)}`
              : `Мойка ${formatRange(washing.startsAt, washing.endsAt)}`
          }
        >
          В эти дни роддом не принимает, вас направят в другой, это нормально.
          {detail && detail.upcomingWashing.length > 1
            ? ` Следующая мойка: ${formatRange(detail.upcomingWashing[1].startsAt, detail.upcomingWashing[1].endsAt)}.`
            : ''}
        </Notice>
      ) : null}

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

      {showVideo ? (
        <section aria-labelledby="m-video">
          <SectionTitle id="m-video">Изнутри</SectionTitle>
          {detail?.video ? (
            <VideoEmbed video={detail.video} title={maternity.name} />
          ) : (
            <Photo ratio="16/9" alt="Видеоэкскурсия: родзал, палата, душ" />
          )}
          <p className="mt-2 px-1 text-caption text-ink-muted">Видеоэкскурсия · без автозапуска</p>
        </section>
      ) : null}

      <section aria-labelledby="m-exc">
        <SectionTitle id="m-exc">Экскурсии</SectionTitle>
        {first ? (
          <Card className="flex flex-col gap-4">
            <div>
              <p className="text-caption font-medium text-ink-muted">Ближайшая</p>
              <p className="text-title font-semibold tabular-nums">
                {formatDateTime(first.startsAt)}
              </p>
              {seatsText(first.seatsLeft, first.capacity) ? (
                <p className="text-body-sm text-ink-muted">
                  {seatsText(first.seatsLeft, first.capacity)}
                </p>
              ) : null}
              {first.note ? <p className="mt-2 text-body-sm">{first.note}</p> : null}
            </div>
            <ButtonLink href={signUpHref} size="lg" fullWidth>
              Записаться на экскурсию
            </ButtonLink>
            <p className="text-center text-caption text-ink-muted">
              Нужен вход по email — это займёт минуту
            </p>
          </Card>
        ) : (
          <Card tone="sunken">
            <p className="text-body-sm text-ink-muted">
              Ближайших дат пока нет. Роддом обычно публикует их за 2–3 недели.
            </p>
          </Card>
        )}
        {more.length ? (
          <List aria-label="Другие даты экскурсий" className="mt-3">
            {more.map((e) => (
              <ListItem
                key={e.id}
                leading={<CalendarDays strokeWidth={1.75} />}
                title={formatDateTime(e.startsAt)}
                description={seatsText(e.seatsLeft, e.capacity) || undefined}
              />
            ))}
          </List>
        ) : null}
      </section>

      {staff.length ? (
        <section aria-labelledby="m-staff">
          <SectionTitle id="m-staff">Кто вас встретит</SectionTitle>
          <StaffStrip staff={staff} />
        </section>
      ) : null}

      <section aria-labelledby="m-services">
        <SectionTitle id="m-services">Условия</SectionTitle>
        <List aria-label="Условия">
          {services.map((s) => {
            const has = maternity.services.includes(s)
            return (
              <ListItem
                key={s}
                leading={has ? <CircleCheck strokeWidth={1.75} /> : <Minus strokeWidth={1.75} />}
                title={s}
                trailing={
                  <span
                    className={
                      has
                        ? 'shrink-0 text-body-sm text-success'
                        : 'shrink-0 text-body-sm text-ink-muted'
                    }
                  >
                    {has ? 'есть' : 'не указано'}
                  </span>
                }
              />
            )
          })}
        </List>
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
          <Card tone="sunken">
            <p className="text-body-sm text-ink-muted">Роддом пока не указал телефоны.</p>
          </Card>
        )}
        <p className="mt-3 px-1 text-caption text-ink-muted">
          Данные присылает роддом. Если что-то не совпадает, сообщите нам — проверим за день.
        </p>
      </section>
    </article>
  )
}
