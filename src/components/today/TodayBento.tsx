import {
  CalendarHeart,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Luggage,
  MapPin,
  MessageCircle,
  MessageCircleHeart,
  MessagesSquare,
  PenLine,
  TriangleAlert,
} from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'

import { formatDayLong, formatDayRange, todayLocalDay } from '@/data/dates'
import type { EventView } from '@/data/events'
import { emptyHomeExtras, type HomeExtras } from '@/data/homeStats'
import type { ListingListItem } from '@/data/listings'
import type { SpecialistListItem } from '@/data/specialists'
import { plural } from '@/data/labels'
import type { TodayView, WashingWarning } from '@/data/today'
import { specialistsHref } from '@/lib/specialists/filters'

import { BagProgressText } from '../catalog/BagChecklist'
import { PHASE_PARAM } from '../flags/phaseParam'
import { ActivityPanel, DaysPanel, RecordPanel, TimelinePanel } from '../home/HomeCards'
import { HomeLinks, type HomeLink } from '../home/HomeLinks'
import { tipSource, type TodayActions } from '../screens/TodayScreen'
import { ListingGallery } from '../listings/ListingCards'
import { SpecialistGallery } from '../specialists/SpecialistGallery'
import { BentoCard, BentoGrid, BentoIcon, BentoPanel } from '../ui/Bento'
import { Notice } from '../ui/Notice'
import { SectionTitle } from '../ui/SectionTitle'
import { BentoFooter } from './BentoFooter'
import { TodayJourney } from './Journey'
import { TaskList } from './TaskList'
import { greetingLine, toTaskItems } from './todayShared'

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
  /** Графики главной; без них — пустые графики (превью в /kit). */
  extras?: HomeExtras
  now?: Date
}

/**
 * Главная вошедшей на ПК (lg+), art-direction-v4. Порядок карточек = порядок в DOM, grid-flow-dense
 * не используем; ряды без дыр в 2 и 4 колонки:
 *   (санитарные дни своего роддома full)
 *   сливовый блок с тропинкой feature | дела wide / «Мои 14 дней» wide
 *   ближайшие дни wide + подсказка wide
 *   беременность: таймлайн санитарных дней full → запись wide + дневник wide
 *   после родов: чат wide + «Рядом» wide → запись wide + дневник wide
 *   ленты full; под сеткой — разделы одной полосой.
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
  const initial = view.name.trim().slice(0, 1).toLocaleUpperCase('ru') || '·'

  const links: HomeLink[] = postpartum
    ? [
        {
          href: '/kabinet/analizy',
          icon: <FlaskConical strokeWidth={1.75} />,
          title: 'Мои анализы',
          subtitle: 'Личный архив бланков',
        },
        {
          href: `/flagi?etap=${PHASE_PARAM.postpartum}`,
          icon: <TriangleAlert strokeWidth={1.75} />,
          iconTone: 'urgent',
          title: 'Красные флаги',
          subtitle: 'После родов: когда звонить 103',
        },
        {
          href: '/chat',
          icon: <MessageCircle strokeWidth={1.75} />,
          title: 'ИИ-помощник',
          subtitle: 'Ответит на вопрос в любое время',
        },
      ]
    : [
        {
          href: view.maternity ? `/roddoma/${view.maternity.slug}` : '/kabinet/roddom',
          icon: <MapPin strokeWidth={1.75} />,
          title: view.maternity ? 'Мой роддом' : 'Выбрать роддом',
          subtitle: maternityStatus(view, ownLane),
        },
        {
          href: '/sumka',
          icon: <Luggage strokeWidth={1.75} />,
          title: 'Сумка в роддом',
          subtitle: <BagProgressText total={bagCount} />,
        },
        {
          href: '/kabinet/analizy',
          icon: <FlaskConical strokeWidth={1.75} />,
          title: 'Мои анализы',
          subtitle: 'Личный архив бланков',
        },
        {
          href: '/flagi',
          icon: <TriangleAlert strokeWidth={1.75} />,
          iconTone: 'urgent',
          title: 'Красные флаги',
          subtitle: 'Когда звонить 103',
        },
        {
          href: '/podderzhka',
          icon: <HeartHandshake strokeWidth={1.75} />,
          iconTone: 'secondary',
          title: 'Поддержка',
          subtitle: 'Психолог, НКО, телефоны доверия',
        },
      ]

  return (
    <div data-wide className="flex flex-col gap-8">
      {justSwitched ? (
        <Notice tone="success" live>
          Готово. Теперь приложение показывает первые недели после родов.
        </Notice>
      ) : null}

      <BentoGrid>
        {!postpartum && view.washing ? <WashingCard washing={view.washing} /> : null}

        <TodayJourney
          view={view}
          extras={x}
          frame="bento"
          snoozed={Boolean(pastDueSnoozed)}
          actions={actions}
          greeting={
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex size-12 shrink-0 items-center justify-center rounded-pill bg-on-inverse/10 font-display text-title-sm font-semibold text-on-inverse-accent"
              >
                {initial}
              </span>
              <h1 className="font-display text-title font-semibold tracking-[-0.02em] text-balance text-on-inverse">
                {greetingLine(view, now)}
              </h1>
            </div>
          }
        />

        {tasks.length ? (
          <BentoPanel size="wide">
            <TaskList tasks={tasks} onToggle={actions?.toggleTask} variant="card" />
          </BentoPanel>
        ) : (
          <BentoCard
            href="/kabinet/nedelya"
            size="wide"
            icon={<CalendarHeart strokeWidth={1.75} />}
            title="Дел на сегодня нет"
            subtitle="Загляните, что полезно знать на этой неделе"
            action="Открыть мою неделю"
            actionVariant="secondary"
          />
        )}

        <ActivityPanel activity={x.activity} frame="bento" />

        <DaysPanel
          events={events}
          week={x.week}
          today={x.today}
          frame="bento"
          title="Ближайшие дни"
        />
        <TipCard view={view} />

        {postpartum ? (
          <>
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
                subtitle="Помогут наладить кормление, контакты в каталоге специалистов"
              />
            )}
            <BentoCard
              href="/podderzhka"
              size="wide"
              tone="lavender"
              icon={<HeartHandshake strokeWidth={1.75} />}
              title="Рядом: психолог, сон, выплаты"
              subtitle="Куда обратиться, если тяжело или есть вопросы"
            />
            <RecordPanel
              record={x.nextRecord}
              today={x.today}
              recordsCount={view.counts.records}
              frame="bento"
              size="wide"
            />
            <DiaryPanel view={view} recentDiary={x.activity.diaryTotal} />
          </>
        ) : (
          <>
            {x.timeline ? (
              <TimelinePanel
                timeline={x.timeline}
                ownId={x.ownMaternityId}
                frame="bento"
                title="Санитарные дни роддомов и ваша дата"
              />
            ) : null}
            <RecordPanel
              record={x.nextRecord}
              today={x.today}
              recordsCount={view.counts.records}
              frame="bento"
              size="wide"
            />
            <DiaryPanel view={view} recentDiary={x.activity.diaryTotal} />
          </>
        )}

        {/* Специалисты и объявления — лентами во всю ширину: сетка без дыр в 2 и 4 колонки. */}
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

      <HomeLinks label="Разделы" links={links} />

      <BentoFooter />
    </div>
  )
}

/** Мой роддом одной фразой: принимает сегодня или санитарные дни до какого числа. */
function maternityStatus(
  view: TodayView,
  ownLane?: NonNullable<HomeExtras['timeline']>['lanes'][number],
): string {
  if (!view.maternity) return 'Предупредим, если он закроется на санитарные дни'
  if (ownLane?.washingToday)
    return `Санитарные дни до ${formatDayLong(ownLane.washingToday.endsAt, ownLane.washingToday.endsAt)}`
  if (ownLane) return 'Сегодня принимает'
  return view.maternity.name
}

/** Дневник: записи и вопросы врачу крупными числами, рядом — новая запись. */
function DiaryPanel({ view, recentDiary }: { view: TodayView; recentDiary: number }) {
  const id = useId()
  const { diary, doctorQuestions } = view.counts
  return (
    <BentoPanel size="wide" labelledBy={id} className="gap-4">
      <SectionTitle id={id} action={{ href: '/kabinet/dnevnik', label: 'Открыть дневник' }}>
        Дневник
      </SectionTitle>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-4">
        <dl className="flex gap-8">
          <div className="flex flex-col">
            <dt className="order-2 text-body-sm text-ink-muted">
              {plural(diary, ['запись', 'записи', 'записей'])}
              {recentDiary ? `, ${recentDiary} за две недели` : ''}
            </dt>
            <dd className="font-display text-display leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
              {diary}
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="order-2 text-body-sm text-ink-muted">
              {plural(doctorQuestions, ['вопрос', 'вопроса', 'вопросов'])} врачу
            </dt>
            <dd className="font-display text-display leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
              {doctorQuestions}
            </dd>
          </div>
        </dl>
        <Link
          href="/kabinet/dnevnik/novaya"
          className="inline-flex min-h-tap items-center gap-2 rounded-pill border border-line-strong px-5 text-body-sm font-semibold text-accent-ink transition-colors duration-200 ease-calm hover:bg-accent-soft"
        >
          <PenLine aria-hidden="true" className="size-5" strokeWidth={1.75} />
          Как вы сегодня?
        </Link>
      </div>
    </BentoPanel>
  )
}

/** Санитарные дни своего роддома рядом с её датой — только если getTodayView отдал предупреждение. */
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
              Санитарные дни в вашем роддоме: {ranges}
            </h2>
            <p className="max-w-[60ch] text-body-sm">
              Это близко к вашей дате. В санитарные дни роддом не принимает, вас направят в другой. Это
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
                title="Подсказка дня"
        subtitle={
          view.hasDate
            ? 'Сегодня без подсказки. Что важно на неделе, смотрите в разделе «Моя неделя»'
            : 'Появится, когда вы укажете дату'
        }
      />
    )
  }
  const tip = view.tip
  return (
    <BentoPanel size="wide" tone="peach" labelledBy={titleId}>
      <div className="flex flex-col gap-3">
        <SectionTitle id={titleId}>Подсказка дня</SectionTitle>
        <p className="text-body text-ink">{tip.text}</p>
        <p className="text-caption text-ink-muted">
          {tipSource(tip)}
        </p>
      </div>
    </BentoPanel>
  )
}
