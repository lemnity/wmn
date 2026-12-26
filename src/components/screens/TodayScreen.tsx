import {
  CalendarCheck,
  CalendarDays,
  HeartHandshake,
  ListChecks,
  MapPin,
  MessagesSquare,
  NotebookPen,
  Sparkles,
} from 'lucide-react'
import Link from 'next/link'

import { formatDayNumeric } from '@/data/dates'
import type { EventView } from '@/data/events'
import type { ListingListItem } from '@/data/listings'
import type { SpecialistListItem } from '@/data/specialists'
import type { TodayView } from '@/data/today'

import {
  mockBreastfeedingChat,
  mockDailyTip,
  mockMaternities,
  mockPostpartumDailyTip,
  type Session,
} from '../mock'
import { EggProgress } from '../egg/EggProgress'
import { MaternitySync } from '../profile/MaternitySync'
import { UrgentButton } from '../shell/UrgentButton'
import { ListingGallery } from '../listings/ListingCards'
import { SpecialistGallery } from '../specialists/SpecialistGallery'
import { BreastfeedingChat } from '../today/BreastfeedingChat'
import { EventsGroup } from '../today/HomeEvents'
import { PastDuePrompt } from '../today/PastDuePrompt'
import { TaskList } from '../today/TaskList'
import { greetingLine, toTaskItems } from '../today/todayShared'
import { WashingNotice } from '../today/WashingNotice'
import { ButtonLink } from '../ui/Button'
import { Card } from '../ui/Card'
import { Avatar, Curtain, HeroHeader } from '../ui/HeroHeader'
import { ListGroup, ListRow } from '../ui/ListGroup'
import { Notice } from '../ui/Notice'
import { StatTile, StatTiles } from '../ui/StatTile'
import { plural } from '@/data/labels'
import { formatDayLong, todayLocalDay } from '@/data/dates'
import { emptyHomeExtras, type HomeExtras } from '@/data/homeStats'
import { ActivityPanel, TimelinePanel, WeekPanel } from '../home/HomeCards'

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

/**
 * «Сегодня» на телефоне и планшете (home.md 5, 6): приветствие с аватаром, неделя по левому краю,
 * плитки с иконками, «Что важно на этой неделе»; в шторке — мойка своего роддома, дела, подсказка,
 * дневник, события рядом. Серверный компонент с клиентскими островами. ПК-версия — TodayBento.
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
  const showWeek = view.hasDate && !view.needsHealthConsent
  const askBirth = showWeek && !postpartum && view.isPastDue && !snoozed
  const tasks = toTaskItems(view)
  const doneCount = tasks.filter((t) => t.done).length
  const name = view.name.trim()

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex items-center gap-3 pt-2">
          <Avatar initial={name.slice(0, 1).toLocaleUpperCase('ru') || '·'} size="sm" />
          <h1 className="text-title-sm font-bold">{greetingLine(view, now)}</h1>
        </div>

        {!view.hasDate ? (
          <div className="mt-4 flex flex-col gap-3 rounded-md bg-on-hero/15 p-4">
            <p className="text-body">
              Укажите дату родов или дату рождения ребёнка — покажем вашу неделю и дела на сегодня.
            </p>
            <ButtonLink href="/kabinet/izmenit" variant="inverse">
              Указать дату
            </ButtonLink>
          </div>
        ) : view.needsHealthConsent ? (
          <div className="mt-4 flex flex-col gap-3 rounded-md bg-on-hero/15 p-4">
            <p className="text-body">Разрешите учитывать дату, чтобы показать вашу неделю.</p>
            <ButtonLink href="/soglasiya?next=/" variant="inverse">
              Разрешить
            </ButtonLink>
          </div>
        ) : askBirth ? (
          <PastDuePrompt snoozeAction={actions?.snoozePastDue} />
        ) : (
          <Link
            href="/kabinet/nedelya"
            aria-label="Открыть мою неделю"
            className="mt-5 block rounded-md"
          >
            <EggProgress
              tone="onHero"
              phase={view.phase}
              week={view.week}
              day={view.day}
              isPastDue={view.isPastDue}
            />
          </Link>
        )}

        {/* Путь до ПДР одной строкой под «Яичком»: дата, дни, триместр (home.md 10.3) */}
        {x.due && showWeek && !askBirth ? (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-on-hero">
            <span className="font-semibold">ПДР {formatDayLong(x.due.day)}</span>
            <span aria-hidden="true" className="text-on-hero-muted">
              ·
            </span>
            <span>
              {x.due.countdown.isPast
                ? 'дата прошла'
                : `осталось ${x.due.countdown.daysLeft} ${plural(x.due.countdown.daysLeft, ['день', 'дня', 'дней'])}`}
            </span>
            <span aria-hidden="true" className="text-on-hero-muted">
              ·
            </span>
            <span>{x.due.countdown.trimester}-й триместр</span>
          </p>
        ) : null}

        <StatTiles label="Разделы">
          <StatTile
            icon={NotebookPen}
            value={view.counts.diary}
            label="дневник"
            title="Дневник"
            unit={plural(view.counts.diary, ['запись', 'записи', 'записей'])}
            href="/kabinet/dnevnik"
          />
          <StatTile
            icon={ListChecks}
            value={tasks.length ? `${doneCount}/${tasks.length}` : '—'}
            label="дела"
            title="Дела на сегодня"
            unit={tasks.length ? 'сделано' : 'нет дел'}
            href={tasks.length ? '#tasks' : '/kabinet/nedelya'}
          />
          {postpartum ? (
            <>
              {view.breastfeedingChatUrl ? (
                <StatTile
                  icon={MessagesSquare}
                  iconTone="secondary"
                  value="Чат"
                  label="кормящих"
                  title="Мамы на ГВ"
                  unit="кормящих"
                  href={view.breastfeedingChatUrl}
                />
              ) : (
                <StatTile
                  icon={CalendarCheck}
                  value={view.counts.records}
                  label="записи"
                  title="Мои записи"
                  unit={plural(view.counts.records, ['запись', 'записи', 'записей'])}
                  href="/kabinet/zapisi"
                />
              )}
              <StatTile
                icon={HeartHandshake}
                value="Помощь"
                label="рядом"
                title="Куда обратиться"
                unit="рядом"
                href="/podderzhka"
              />
            </>
          ) : (
            <>
              <StatTile
                icon={CalendarCheck}
                value={view.counts.records}
                label="записи"
                title="Мои записи"
                unit={plural(view.counts.records, ['запись', 'записи', 'записей'])}
                href="/kabinet/zapisi"
              />
              <StatTile
                icon={MapPin}
                value={view.maternity ? 'Мой' : '—'}
                label="роддом"
                title={view.maternity ? view.maternity.name : 'Выбрать роддом'}
                unit="роддом"
                href={view.maternity ? `/roddoma/${view.maternity.slug}` : '/kabinet/roddom'}
              />
            </>
          )}
        </StatTiles>

        {showWeek && !askBirth ? (
          <ButtonLink
            href="/kabinet/nedelya"
            variant="inverse"
            size="lg"
            fullWidth
            className="mt-6"
            icon={<CalendarDays aria-hidden="true" className="size-5" strokeWidth={2} />}
          >
            Что важно на этой неделе
          </ButtonLink>
        ) : null}
      </HeroHeader>

      <Curtain>
        {justSwitched ? (
          <Notice tone="success" live>
            Готово. Теперь приложение показывает первые недели после родов.
          </Notice>
        ) : null}

        {postpartum && view.breastfeedingChatUrl ? (
          <BreastfeedingChat url={view.breastfeedingChatUrl} />
        ) : null}

        {!postpartum && view.washing ? <WashingNotice washing={view.washing} /> : null}

        {tasks.length ? <TaskList tasks={tasks} onToggle={actions?.toggleTask} /> : null}

        <ActivityPanel activity={x.activity} frame="card" />

        <WeekPanel week={x.week} frame="card" />

        {view.tip ? (
          <Card as="section" aria-labelledby="tip-title" className="flex flex-col gap-2">
            <h2
              id="tip-title"
              className="flex items-center gap-2 text-body-sm font-semibold text-accent"
            >
              <Sparkles aria-hidden="true" className="size-5" strokeWidth={1.75} />
              Подсказка дня
            </h2>
            <p className="text-body text-ink">{view.tip.text}</p>
            <p className="text-caption text-ink-muted">
              {view.tip.reviewedAt
                ? `Проверено врачом ${formatDayNumeric(view.tip.reviewedAt)}${view.tip.reviewedBy ? ` · ${view.tip.reviewedBy}` : ''}`
                : view.tip.source}
            </p>
          </Card>
        ) : null}

        <ListGroup title="Дневник">
          <ListRow
            href="/kabinet/dnevnik/novaya"
            icon={<NotebookPen strokeWidth={1.75} />}
            label="Как вы сегодня?"
          />
          <ListRow
            href="/kabinet/dnevnik?tab=doctor"
            label="Вопросы врачу"
            value={view.counts.doctorQuestions ? String(view.counts.doctorQuestions) : undefined}
          />
        </ListGroup>

        {postpartum ? (
          <ListGroup title="Рядом">
            <ListRow
              href="/podderzhka"
              icon={<HeartHandshake strokeWidth={1.75} />}
              label="Психолог, сон, выплаты"
              description="Куда обратиться, если тяжело или есть вопросы"
            />
          </ListGroup>
        ) : null}

        <EventsGroup title={postpartum ? 'События' : 'Рядом с вами'} events={events} />

        {!postpartum && x.timeline ? (
          <TimelinePanel
            timeline={x.timeline}
            ownId={x.ownMaternityId}
            frame="card"
            title="Мойки и ваша дата"
          />
        ) : null}

        <SpecialistGallery specialists={specialists} />

        <ListingGallery listings={listings} />

        <UrgentButton size="block" />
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
