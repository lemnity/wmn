import { ChevronRight, MapPin, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'

import { formatDayLong, formatDayNumeric, formatDayRange, todayLocalDay } from '@/data/dates'
import type { EventView } from '@/data/events'
import { emptyHomeExtras, type HomeExtras } from '@/data/homeStats'
import type { ListingListItem } from '@/data/listings'
import type { SpecialistListItem } from '@/data/specialists'
import type { TodayView } from '@/data/today'
import { homeDays, maternityStatus, type HomeDayItem } from '@/lib/home'
import { monthShort, weekdayOf, type WeekStripDay } from '@/lib/homeCharts'

import {
  mockBreastfeedingChat,
  mockDailyTip,
  mockMaternities,
  mockPostpartumDailyTip,
  type Session,
} from '../mock'
import { PHASE_PARAM } from '../flags/phaseParam'
import { eventPrice } from '../events/format'
import { WeekStrip } from '../home/WeekStrip'
import { ListingGallery } from '../listings/ListingCards'
import { MaternitySync } from '../profile/MaternitySync'
import { SpecialistGallery } from '../specialists/SpecialistGallery'
import { BreastfeedingChat } from '../today/BreastfeedingChat'
import { relativeDay } from '../today/HomeEvents'
import { TodayJourney } from '../today/Journey'
import { TaskList } from '../today/TaskList'
import { greetingLine, toTaskItems } from '../today/todayShared'
import { WashingNotice } from '../today/WashingNotice'
import { cn } from '../ui/cn'
import { Avatar, Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { SectionTitle } from '../ui/SectionTitle'

export type TodayActions = {
  toggleTask: (taskId: number, done: boolean) => Promise<{ ok: boolean }>
  snoozePastDue: () => Promise<void>
}

type Props =
  | {
      view: TodayView
      actions?: TodayActions
      /** «Пока нет» нажато меньше 3 дней назад — вопрос о родах не показываем. */
      pastDueSnoozed?: boolean
      /** Только что перешла на этап после родов. */
      justSwitched?: boolean
      /** «Рядом с вами»: уже отобранные nearbyEvents. */
      events?: EventView[]
      /** Случайные специалисты для ленты — перемешаны на сервере. */
      specialists?: SpecialistListItem[]
      /** Свежие объявления для ленты «Объявления»; пусто — блока нет. */
      listings?: ListingListItem[]
      /** Графики главной (home.md 10); без них — пустые. */
      extras?: HomeExtras
      now?: Date
    }
  /** Превью в /kit на моках. */
  | { session: Session }

/** Моковый TodayView для превью экрана в /kit — чтобы витрина не зависела от БД. */
export function mockTodayView(session: Session): TodayView {
  const postpartum = session.stage === 'postpartum'
  const tip = postpartum ? mockPostpartumDailyTip : mockDailyTip
  const m = mockMaternities[0]
  return {
    name: session.name ?? '',
    phase: postpartum ? 'postpartum' : 'pregnancy',
    week: session.week ?? 1,
    day: session.day ?? 1,
    isPastDue: !postpartum && (session.week ?? 0) >= 40,
    needsHealthConsent: false,
    hasDate: true,
    tip: { id: 'tip', text: tip.text, source: tip.source },
    tasks: postpartum
      ? [
          { id: '1', text: 'Запишитесь на осмотр к гинекологу', kind: 'action', done: false },
          { id: '2', text: 'Проверьте, какие выплаты положены', kind: 'read', done: false },
        ]
      : [
          { id: '1', text: 'Запишите вопросы к следующему приёму', kind: 'diary', done: false },
          {
            id: '2',
            text: 'Посмотрите видеоэкскурсию по своему роддому',
            kind: 'read',
            done: false,
          },
          { id: '3', text: 'Положите в сумку документы', kind: 'prepare', done: false },
        ],
    washing: postpartum
      ? null
      : {
          maternity: { id: m.id, name: m.name, slug: m.slug },
          periods: m.washingPeriods.slice(0, 1),
          alternatives: mockMaternities
            .slice(1)
            .map((x) => ({ id: x.id, name: x.name, slug: x.slug })),
        },
    maternity: { id: m.id, name: m.name, slug: m.slug },
    counts: { diary: 12, doctorQuestions: 3, records: 1 },
    breastfeedingChatUrl: postpartum ? mockBreastfeedingChat.url : null,
  }
}

/** «Подсказка дня»: текст и источник — без «·», врач и дата словами. */
export function tipSource(tip: NonNullable<TodayView['tip']>): string | undefined {
  if (!tip.reviewedAt) return tip.source
  return `Проверено врачом ${formatDayNumeric(tip.reviewedAt)}${tip.reviewedBy ? `, ${tip.reviewedBy}` : ''}`
}

/**
 * «Ближайшие дни»: полоса недели и одна лента по датам — события рядом и свои записи
 * (мероприятия, экскурсии, приёмы специалистов) вперемешку по времени. Свои отмечены «вы записаны».
 * Строки, не карточки; пунктир той же «тропинки», что и в EventRibbon.
 */
function DaysSection({
  items,
  week,
  today,
}: {
  items: HomeDayItem[]
  week: WeekStripDay[]
  today: string
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <SectionTitle id={id} action={{ href: '/sobytiya', label: 'Афиша' }}>
        Ближайшие дни
      </SectionTitle>
      {week.length ? <WeekStrip days={week} /> : null}
      {items.length ? (
        <ol className="flex flex-col">
          {items.map((it, i) => {
            const rel = relativeDay(today, it.day)
            const time = it.startsAt.slice(11, 16)
            const tail = it.mine
              ? 'вы записаны'
              : it.price !== undefined
                ? eventPrice(it.price).toLowerCase()
                : null
            return (
              <li key={it.key} className="grid grid-cols-[3rem_1fr] gap-x-3">
                <span aria-hidden="true" className="flex flex-col pt-3 leading-none">
                  <span className="font-display text-title-sm font-semibold text-ink tabular-nums">
                    {Number(it.day.slice(8, 10))}
                  </span>
                  <span className="mt-1 text-caption text-ink-muted">
                    {monthShort(it.day)}, {weekdayOf(it.day)}
                  </span>
                </span>
                <Link
                  href={it.href}
                  className={cn(
                    'group relative flex min-h-tap-lg flex-col justify-center rounded-r-md border-l-2 border-dashed border-path-track py-3 pr-2 pl-5 transition-colors duration-200 ease-calm hover:bg-surface-sunken',
                    i === items.length - 1 && 'border-l-transparent',
                  )}
                >
                  {/* Точка дня на линии: своя запись — кольцо акцента, событие — точка тропинки */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-[1.15rem] -left-[7px] size-3 rounded-pill border-2',
                      it.mine ? 'border-accent bg-canvas' : 'border-canvas bg-path',
                    )}
                  />
                  <span className="text-body-sm font-semibold text-balance text-ink group-hover:underline group-hover:underline-offset-4">
                    {it.title}
                  </span>
                  <span
                    className={cn(
                      'text-caption tabular-nums',
                      it.mine ? 'font-medium text-accent' : 'text-ink-muted',
                    )}
                  >
                    <span className="sr-only">{formatDayLong(it.day)}, </span>
                    {`${rel[0].toUpperCase()}${rel.slice(1)} в ${time}`}
                    {tail ? `, ${tail}` : ''}
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="text-body-sm text-ink-muted">
          В ближайшие две недели событий рядом нет. Новые даты появятся в афише.
        </p>
      )}
    </section>
  )
}

/** «Красные флаги» одной строкой рядом с делами: красный допустим только здесь и у «Срочно». */
function RedFlagsLink({ postpartum }: { postpartum: boolean }) {
  return (
    <Link
      href={postpartum ? `/flagi?etap=${PHASE_PARAM.postpartum}` : '/flagi'}
      className="group -mt-4 flex min-h-tap items-center gap-3 rounded-lg bg-surface px-4 py-2 transition-colors duration-200 ease-calm hover:bg-surface-sunken"
    >
      <TriangleAlert aria-hidden="true" className="size-5 shrink-0 text-urgent-ink" strokeWidth={1.75} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body-sm font-semibold text-urgent-ink">Красные флаги</span>
        <span className="text-caption text-ink-muted">Когда звонить 103, не дожидаясь приёма</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
    </Link>
  )
}

/**
 * «Сегодня» на телефоне и планшете (art-direction-v4). Сверху вниз: приветствие и сливовый блок
 * недели; одна плашка о санитарных днях (только если они на её дату); дела на сегодня и строка
 * «Красные флаги»; «Ближайшие дни» — одна лента событий и своих записей; подсказка дня;
 * «Мой роддом» одной строкой (статус согласован с плашкой); специалисты и объявления.
 * Без дублей меню: дневник, записи, анализы, сумка — в навигации; «Срочно» — всегда в шапке;
 * «Мои 14 дней» — на «Моей неделе», график санитарных дней — в разделе роддомов.
 * Серверный компонент с клиентскими островами. ПК-версия — TodayBento.
 * Тихий режим сюда не попадает: для него QuietHome (rules.md 1.6).
 */
export function TodayScreen(props: Props) {
  const isMock = 'session' in props
  const view = isMock ? mockTodayView(props.session) : props.view
  const actions = isMock ? undefined : props.actions
  const snoozed = isMock ? false : Boolean(props.pastDueSnoozed)
  const justSwitched = isMock ? false : Boolean(props.justSwitched)
  const events = isMock ? [] : (props.events ?? [])
  const specialists = isMock ? [] : (props.specialists ?? [])
  const listings = isMock ? [] : (props.listings ?? [])
  const now = isMock ? new Date('2026-12-26T09:00:00Z') : (props.now ?? new Date())
  const x = (isMock ? undefined : props.extras) ?? emptyHomeExtras(todayLocalDay(now))

  const postpartum = view.phase === 'postpartum'
  const tasks = toTaskItems(view)
  const name = view.name.trim()
  const ownLane = x.timeline?.lanes.find((l) => l.id === x.ownMaternityId)
  const washing = postpartum ? null : view.washing
  const days = homeDays(events, x.records)

  return (
    <div className="flex flex-col">
      <HeroHeader className="pb-16">
        <div className="flex items-center gap-3 pt-2 pb-5">
          <Avatar initial={name.slice(0, 1).toLocaleUpperCase('ru') || '·'} size="sm" />
          <h1 className="font-display text-title-sm font-semibold tracking-[-0.01em]">
            {greetingLine(view, now)}
          </h1>
        </div>
        <TodayJourney
          view={view}
          extras={x}
          frame="card"
          snoozed={snoozed}
          actions={actions}
        />
      </HeroHeader>

      <Curtain className="gap-8">
        {justSwitched ? (
          <Notice tone="success" live>
            Готово. Теперь приложение показывает первые недели после родов.
          </Notice>
        ) : null}

        {washing ? <WashingNotice washing={washing} scheduleLink /> : null}

        {postpartum && view.breastfeedingChatUrl ? (
          <BreastfeedingChat url={view.breastfeedingChatUrl} />
        ) : null}

        {tasks.length ? <TaskList tasks={tasks} onToggle={actions?.toggleTask} /> : null}
        <RedFlagsLink postpartum={postpartum} />

        <DaysSection items={days} week={x.week} today={x.today} />

        {view.tip ? (
          <section aria-labelledby="tip-title" className="flex flex-col gap-2 rounded-lg bg-hero p-5">
            <SectionTitle id="tip-title" size="sm">
              Подсказка дня
            </SectionTitle>
            <p className="text-body text-ink">{view.tip.text}</p>
            {tipSource(view.tip) ? (
              <p className="text-caption text-ink-muted">{tipSource(view.tip)}</p>
            ) : null}
          </section>
        ) : null}

        {!postpartum ? (
          <ListGroup title="Мой роддом">
            <ListRow
              href={view.maternity ? `/roddoma/${view.maternity.slug}` : '/kabinet/roddom'}
              icon={<MapPin strokeWidth={1.75} />}
              label={view.maternity ? view.maternity.name : 'Выбрать роддом'}
              description={
                view.maternity
                  ? maternityStatus({
                      washingToday: ownLane?.washingToday ?? null,
                      nextWashing: ownLane?.nextWashing ?? null,
                      nearDue: washing?.periods ?? [],
                      known: Boolean(ownLane),
                      formatRange: formatDayRange,
                      formatDay: (d) => formatDayLong(d, d),
                    })
                  : 'Подскажем, если он закроется на санитарные дни'
              }
            />
          </ListGroup>
        ) : null}

        <SpecialistGallery specialists={specialists} />

        <ListingGallery listings={listings} />

        {!isMock && view.maternity?.phone ? (
          <MaternitySync
            phone={view.maternity.phone}
            name={view.maternity.name}
            slug={view.maternity.slug}
          />
        ) : null}
      </Curtain>
    </div>
  )
}
