import {
  CalendarHeart,
  ChevronRight,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Luggage,
  MapPin,
  MessageCircleHeart,
  MessagesSquare,
  NotebookPen,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'

import { formatDayLong, formatDayNumeric, formatDayRange, todayLocalDay } from '@/data/dates'
import type { EventView } from '@/data/events'
import { emptyHomeExtras, type HomeExtras } from '@/data/homeStats'
import type { ListingListItem } from '@/data/listings'
import type { SpecialistListItem } from '@/data/specialists'
import { plural } from '@/data/labels'
import type { TodayView, WashingWarning } from '@/data/today'
import { specialistsHref } from '@/lib/specialists/filters'

import { BagProgressText } from '../catalog/BagChecklist'
import { EggProgress } from '../egg/EggProgress'
import { PHASE_PARAM } from '../flags/phaseParam'
import { ActivityPanel, DuePanel, RecordPanel, TimelinePanel, WeekPanel } from '../home/HomeCards'
import type { TodayActions } from '../screens/TodayScreen'
import { ListingGallery } from '../listings/ListingCards'
import { SpecialistGallery } from '../specialists/SpecialistGallery'
import { BentoCard, BentoGrid, BentoIcon, BentoPanel } from '../ui/Bento'
import { Notice } from '../ui/Notice'
import { BentoFooter } from './BentoFooter'
import { EventLinks } from './HomeEvents'
import { PastDuePrompt } from './PastDuePrompt'
import { TaskList } from './TaskList'
import { greetingLine, toTaskItems } from './todayShared'

/** Единственная залитая фиолетовая кнопка экрана — на тёмной карточке светло-фиолетовая (7.52:1). */
const darkPrimary =
  'inline-flex min-h-tap items-center justify-center gap-2 self-start rounded-pill bg-on-inverse-accent px-5 text-body-sm font-semibold text-inverse transition-colors duration-200 ease-calm hover:bg-on-inverse-accent/90'

export type TodayBentoProps = {
  view: TodayView
  actions?: TodayActions
  pastDueSnoozed?: boolean
  justSwitched?: boolean
  /** «Рядом с вами»: уже отобранные nearbyEvents (до двух, на 14 дней). */
  events: EventView[]
  bagCount: number
  /** Случайные специалисты для ленты — перемешаны на сервере; пусто — ленты нет. */
  specialists?: SpecialistListItem[]
  /** Свежие объявления — лента во всю ширину; пусто — ленты нет. */
  listings?: ListingListItem[]
  /** Графики главной (home.md 10); без них — пустые графики (превью в /kit). */
  extras?: HomeExtras
  now?: Date
}

/**
 * Главная вошедшей на ПК (lg+): бенто по home.md 10.6 («Жду малыша») и 10.7 («Уже родила»).
 * Данные и действия те же, что у мобильной «Сегодня» (TodayScreen). Порядок карточек = порядок в DOM;
 * каждый ряд в сумме 4 колонки (2 — у узкой сетки): feature+feature | wide+square+square | full |
 * wide+wide | 4×square — без дыр в 2 и 4 колонки (desktop.md 5.4), grid-flow-dense не используем.
 */
export function TodayBento({
  view,
  actions,
  pastDueSnoozed,
  justSwitched,
  events,
  bagCount,
  specialists = [],
  listings = [],
  extras,
  now = new Date(),
}: TodayBentoProps) {
  const postpartum = view.phase === 'postpartum'
  const tasks = toTaskItems(view)
  const x = extras ?? emptyHomeExtras(todayLocalDay(now))
  const ownLane = x.timeline?.lanes.find((l) => l.id === x.ownMaternityId)

  return (
    <div data-wide className="flex flex-col gap-8">
      {justSwitched ? (
        <Notice tone="success" live>
          Готово. Теперь приложение показывает первые недели после родов.
        </Notice>
      ) : null}

      <BentoGrid>
        {!postpartum && view.washing ? <WashingCard washing={view.washing} /> : null}

        <TodayCard view={view} now={now} snoozed={Boolean(pastDueSnoozed)} actions={actions} />

        {tasks.length ? (
          <BentoPanel size="feature">
            <TaskList tasks={tasks} onToggle={actions?.toggleTask} variant="card" />
          </BentoPanel>
        ) : (
          <BentoCard
            href="/kabinet/nedelya"
            size="feature"
            icon={<CalendarHeart strokeWidth={1.75} />}
            title="Моя неделя: что важно сейчас"
            subtitle="Дел на сегодня нет. Загляните, что полезно знать на этой неделе."
          />
        )}

        {postpartum ? (
          <>
            <ActivityPanel activity={x.activity} frame="bento" />
            {view.breastfeedingChatUrl ? (
              <BentoCard
                href={view.breastfeedingChatUrl}
                size="wide"
                tone="blue"
                icon={<MessagesSquare strokeWidth={1.75} />}
                iconTone="secondary"
                title="Чат кормящих мам"
                subtitle="Если вы кормите грудью и что-то не получается, здесь подскажут"
                action="Открыть чат"
                actionVariant="secondary"
              />
            ) : (
              <BentoCard
                href={specialistsHref({ spec: 'breastfeeding' })}
                size="wide"
                tone="blue"
                icon={<MessageCircleHeart strokeWidth={1.75} />}
                iconTone="secondary"
                title="Консультанты по грудному вскармливанию"
                subtitle="Помогут наладить кормление — контакты в каталоге специалистов"
              />
            )}
            <WeekPanel week={x.week} frame="bento" />
            <TipCard view={view} />
            <DiaryCard view={view} recentDiary={x.activity.diaryTotal} />
            <RecordPanel
              record={x.nextRecord}
              today={x.today}
              recordsCount={view.counts.records}
              frame="bento"
            />
            <AnalysesCard />
            <BentoCard
              href={`/flagi?etap=${PHASE_PARAM.postpartum}`}
              icon={<TriangleAlert strokeWidth={1.75} />}
              iconTone="urgent"
              title="Красные флаги"
              subtitle="После родов: когда звонить 103"
            />
            <BentoCard
              href="/podderzhka"
              size="wide"
              tone="lavender"
              icon={<HeartHandshake strokeWidth={1.75} />}
              title="Рядом: психолог, сон, выплаты"
              subtitle="Куда обратиться, если тяжело или есть вопросы"
            />
            <EventsCard title="Мероприятия" events={events} />
          </>
        ) : (
          <>
            <ActivityPanel activity={x.activity} frame="bento" />
            {x.due ? (
              <DuePanel due={x.due} frame="bento" />
            ) : (
              <BentoCard
                href="/kabinet/nedelya"
                icon={<CalendarHeart strokeWidth={1.75} />}
                title="Моя неделя"
                subtitle="Что важно знать на этой неделе"
              />
            )}
            <DiaryCard view={view} recentDiary={x.activity.diaryTotal} />

            {x.timeline ? (
              <TimelinePanel
                timeline={x.timeline}
                ownId={x.ownMaternityId}
                frame="bento"
                title="Мойки роддомов и ваша дата"
              />
            ) : null}

            <WeekPanel week={x.week} frame="bento" />
            <EventsCard title="Рядом с вами" events={events} />

            <TipCard view={view} />
            <RecordPanel
              record={x.nextRecord}
              today={x.today}
              recordsCount={view.counts.records}
              frame="bento"
            />
            <BentoCard
              href={view.maternity ? `/roddoma/${view.maternity.slug}` : '/kabinet/roddom'}
              icon={<MapPin strokeWidth={1.75} />}
              title="Мой роддом"
              subtitle={view.maternity ? view.maternity.name : 'Выбрать'}
            >
              {ownLane ? (
                <span
                  className={
                    ownLane.washingToday
                      ? 'inline-flex rounded-xs bg-wash-warning-soft px-2 py-0.5 text-caption font-medium text-wash-warning-ink'
                      : 'text-body-sm font-semibold text-ink'
                  }
                >
                  {ownLane.washingToday
                    ? `Мойка до ${formatDayLong(ownLane.washingToday.endsAt)}`
                    : 'Сегодня принимает'}
                </span>
              ) : null}
            </BentoCard>

            <BentoCard
              href="/sumka"
              icon={<Luggage strokeWidth={1.75} />}
              title="Сумка в роддом"
              subtitle={<BagProgressText total={bagCount} />}
            />
            <AnalysesCard />
            <BentoCard
              href="/flagi"
              icon={<TriangleAlert strokeWidth={1.75} />}
              iconTone="urgent"
              title="Красные флаги"
              subtitle="Когда звонить 103"
            />
            <BentoCard
              href="/podderzhka"
              tone="blue"
              icon={<HeartHandshake strokeWidth={1.75} />}
              iconTone="secondary"
              title="Поддержка"
              subtitle="Психолог, НКО, телефоны доверия"
            />
          </>
        )}

        {/* Специалисты — лентой во всю ширину вместо квадратной карточки (без дубля, без дыр). */}
        {specialists.length ? (
          <BentoPanel size="full" className="min-h-0">
            <SpecialistGallery specialists={specialists} />
          </BentoPanel>
        ) : null}

        {/* Объявления — тоже лентой во всю ширину: сетка остаётся без дыр в 2 и 4 колонки. */}
        {listings.length ? (
          <BentoPanel size="full" className="min-h-0">
            <ListingGallery listings={listings} />
          </BentoPanel>
        ) : null}
      </BentoGrid>

      <BentoFooter />
    </div>
  )
}

/** Карточка «Сегодня»: приветствие (h1 страницы на ПК), неделя и единственная фиолетовая кнопка. */
function TodayCard({
  view,
  now,
  snoozed,
  actions,
}: {
  view: TodayView
  now: Date
  snoozed: boolean
  actions?: TodayActions
}) {
  const postpartum = view.phase === 'postpartum'
  const showWeek = view.hasDate && !view.needsHealthConsent
  const askBirth = showWeek && !postpartum && view.isPastDue && !snoozed
  const initial = view.name.trim().slice(0, 1).toLocaleUpperCase('ru') || '·'
  const titleId = useId()

  return (
    <BentoPanel size="feature" tone="dark" labelledBy={titleId}>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-pill bg-on-inverse/10 text-title-sm font-bold text-on-inverse-accent"
        >
          {initial}
        </span>
        <h1 id={titleId} className="text-title font-bold text-balance">
          {greetingLine(view, now)}
        </h1>
      </div>

      {!view.hasDate ? (
        <div className="mt-auto flex flex-col gap-4 pt-8">
          <p className="max-w-[36ch] text-body text-on-inverse-muted">
            Укажите дату родов или дату рождения ребёнка — покажем вашу неделю и дела на сегодня.
          </p>
          <Link href="/kabinet/izmenit" className={darkPrimary}>
            Указать дату
          </Link>
        </div>
      ) : view.needsHealthConsent ? (
        <div className="mt-auto flex flex-col gap-4 pt-8">
          <p className="max-w-[36ch] text-body text-on-inverse-muted">
            Разрешите учитывать дату, чтобы показать вашу неделю.
          </p>
          <Link href="/soglasiya?next=/" className={darkPrimary}>
            Разрешить
          </Link>
        </div>
      ) : askBirth ? (
        <PastDuePrompt snoozeAction={actions?.snoozePastDue} tone="inverse" />
      ) : (
        <>
          <EggProgress
            tone="onInverse"
            phase={view.phase}
            week={view.week}
            day={view.day}
            isPastDue={view.isPastDue}
            className="mt-8"
          />
          <Link href="/kabinet/nedelya" className={`${darkPrimary} mt-auto`}>
            Что важно на этой неделе
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </>
      )}
    </BentoPanel>
  )
}

/** Мойка своего роддома рядом с её датой — только если getTodayView отдал предупреждение. */
function WashingCard({ washing }: { washing: WashingWarning }) {
  const ranges = washing.periods.map((p) => formatDayRange(p.startsAt, p.endsAt)).join(', ')
  const titleId = useId()
  const linkClass =
    'inline-flex min-h-tap items-center font-semibold underline underline-offset-4 hover:no-underline'
  return (
    <BentoPanel size="full" tone="wash" labelledBy={titleId} className="min-h-0">
      <div className="flex flex-col gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <BentoIcon icon={<Droplets strokeWidth={1.75} />} tone="wash" iconTone="wash" />
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-body font-semibold">
              {ranges} — мойка в вашем роддоме
            </h2>
            <p className="max-w-[60ch] text-body-sm">
              Это близко к вашей дате. В дни мойки роддом не принимает, вас направят в другой — это
              нормально.
            </p>
          </div>
        </div>
        <div className="flex flex-col pl-14">
          {washing.alternatives.length ? (
            <>
              <p className="text-body-sm font-semibold">Какие роддома принимают в эти дни</p>
              <ul className="flex flex-wrap gap-x-4">
                {washing.alternatives.map((m) => (
                  <li key={m.id}>
                    <Link href={`/roddoma/${m.slug}`} className={linkClass}>
                      {m.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Link href="/roddoma" className={linkClass}>
              Какие роддома принимают
            </Link>
          )}
        </div>
      </div>
    </BentoPanel>
  )
}

function TipCard({ view }: { view: TodayView }) {
  const titleId = useId()
  if (!view.tip) {
    return (
      <BentoCard
        href={view.hasDate ? '/kabinet/nedelya' : '/kabinet/izmenit'}
        size="wide"
        tone="peach"
        icon={<Sparkles strokeWidth={1.75} />}
        title="Подсказка дня"
        subtitle={
          view.hasDate
            ? 'Сегодня без подсказки — что важно на неделе, в разделе «Моя неделя»'
            : 'Появится, когда вы укажете дату'
        }
      />
    )
  }
  const tip = view.tip
  return (
    <BentoPanel size="wide" tone="peach" labelledBy={titleId}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <BentoIcon icon={<Sparkles strokeWidth={1.75} />} tone="peach" />
          <h2 id={titleId} className="text-body font-semibold">
            Подсказка дня
          </h2>
        </div>
        <p className="text-body text-ink">{tip.text}</p>
        <p className="text-caption text-ink-muted">
          {tip.reviewedAt
            ? `Проверено врачом ${formatDayNumeric(tip.reviewedAt)}${tip.reviewedBy ? ` · ${tip.reviewedBy}` : ''}`
            : tip.source}
        </p>
      </div>
    </BentoPanel>
  )
}

/** Дневник крупными цифрами: записи и вопросы врачу к следующему приёму. */
function DiaryCard({ view, recentDiary }: { view: TodayView; recentDiary: number }) {
  const { diary, doctorQuestions } = view.counts
  return (
    <BentoCard
      href="/kabinet/dnevnik"
      icon={<NotebookPen strokeWidth={1.75} />}
      title="Дневник"
      subtitle={
        diary
          ? recentDiary
            ? `${recentDiary} ${plural(recentDiary, ['запись', 'записи', 'записей'])} за 2 недели`
            : 'Как вы сегодня?'
          : 'Как вы сегодня? Первая запись — за минуту'
      }
    >
      {diary || doctorQuestions ? (
        <dl className="flex gap-5">
          <div className="flex flex-col">
            <dt className="order-2 text-caption text-ink-muted">
              {plural(diary, ['запись', 'записи', 'записей'])}
            </dt>
            <dd className="text-[2rem] leading-none font-bold tracking-[-0.02em] text-ink">
              {diary}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="order-2 text-caption text-ink-muted">
              {plural(doctorQuestions, ['вопрос', 'вопроса', 'вопросов'])} врачу
            </dt>
            <dd className="text-[2rem] leading-none font-bold tracking-[-0.02em] text-ink">
              {doctorQuestions}
            </dd>
          </div>
        </dl>
      ) : null}
    </BentoCard>
  )
}

function AnalysesCard() {
  return (
    <BentoCard
      href="/kabinet/analizy"
      icon={<FlaskConical strokeWidth={1.75} />}
      title="Мои анализы"
      subtitle="Ваш личный архив"
    />
  )
}

/** «Рядом с вами» / «Мероприятия»: 1–2 события с «листком» даты или заглушка — сетка не ломается. */
function EventsCard({ title, events }: { title: string; events: EventView[] }) {
  const id = useId()
  return (
    <BentoPanel size="wide" labelledBy={id}>
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <BentoIcon icon={<CalendarHeart strokeWidth={1.75} />} />
          <Link
            href="/sobytiya"
            className="-my-2 inline-flex min-h-tap items-center gap-0.5 text-body-sm font-medium text-accent hover:underline hover:underline-offset-4"
          >
            События
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <h2 id={id} className="text-body font-semibold">
          {title}
        </h2>
        {events.length ? (
          <EventLinks events={events} />
        ) : (
          <p className="text-body-sm text-ink-muted">Ближайших событий нет.</p>
        )}
      </div>
    </BentoPanel>
  )
}
