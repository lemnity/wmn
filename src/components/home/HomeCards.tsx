import {
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  Droplets,
  Sprout,
} from 'lucide-react'
import Link from 'next/link'
import { useId, type ReactNode } from 'react'

import { formatDayLong } from '@/data/dates'
import type { HomeExtras, NextRecord } from '@/data/homeStats'
import { plural } from '@/data/labels'
import { dayDiff, type Activity, type WashTimeline, type WeekStripDay } from '@/lib/homeCharts'

import { BentoIcon, BentoPanel, type BentoSize, type BentoTone } from '../ui/Bento'
import { cn } from '../ui/cn'
import { ActivityChart } from './ActivityChart'
import { DueRing } from './DueRing'
import { WashTimelineChart } from './WashTimelineChart'
import { WeekStrip } from './WeekStrip'

/** bento — карточка ПК-сетки (BentoPanel), card — карточка мобильной «шторки». */
export type HomeFrame = 'bento' | 'card'

function Frame({
  frame,
  size = 'wide',
  tone = 'surface',
  labelledBy,
  className,
  children,
}: {
  frame: HomeFrame
  size?: BentoSize
  tone?: BentoTone
  labelledBy: string
  className?: string
  children: ReactNode
}) {
  if (frame === 'bento') {
    return (
      <BentoPanel
        size={size}
        tone={tone}
        labelledBy={labelledBy}
        className={cn('gap-4', className)}
      >
        {children}
      </BentoPanel>
    )
  }
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        'flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-xs',
        className,
      )}
    >
      {children}
    </section>
  )
}

const moreLink =
  '-my-2 inline-flex min-h-tap shrink-0 items-center gap-0.5 text-body-sm font-medium text-accent hover:underline hover:underline-offset-4'

function Head({
  id,
  icon,
  title,
  link,
  iconTone,
}: {
  id: string
  icon: ReactNode
  title: string
  link?: { href: string; label: string }
  iconTone?: 'accent' | 'wash' | 'secondary'
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <BentoIcon icon={icon} iconTone={iconTone} />
        <h2 id={id} className="text-body font-semibold text-ink">
          {title}
        </h2>
      </div>
      {link ? (
        <Link href={link.href} className={moreLink}>
          {link.label}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : null}
    </div>
  )
}

/** «Сегодня», «завтра», «через 5 дней» — для обратного отсчёта до записи. */
export function relativeDay(today: string, day: string): string {
  const n = dayDiff(today, day)
  if (n <= 0) return 'сегодня'
  if (n === 1) return 'завтра'
  if (n === 2) return 'послезавтра'
  return `через ${n} ${plural(n, ['день', 'дня', 'дней'])}`
}

/**
 * Таймлайн моек в карточке: крупно «принимают сегодня N из M», ниже — дорожки.
 * Гостю — главное преимущество сервиса; вошедшей — ещё и метка её ПДР.
 */
export function TimelinePanel({
  timeline,
  ownId,
  frame,
  title = 'Когда роддома закрыты на мойку',
}: {
  timeline: WashTimeline
  ownId?: string | null
  frame: HomeFrame
  title?: string
}) {
  const id = useId()
  const total = timeline.lanes.length
  if (!total) return null
  const washing = timeline.lanes.filter((l) => l.washingToday)
  const soon = timeline.lanes.filter((l) => l.nextWashing).length
  return (
    <Frame frame={frame} size="full" labelledBy={id} className="min-h-0">
      <Head
        id={id}
        icon={<CalendarRange strokeWidth={1.75} />}
        title={title}
        link={{ href: '/roddoma', label: frame === 'bento' ? 'Все роддома' : 'Все' }}
      />
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <p className="flex items-baseline gap-2">
          <span className="text-[2.5rem] leading-none font-bold tracking-[-0.02em] text-ink">
            {timeline.acceptingToday}
            <span className="text-title-sm font-semibold text-ink-muted"> из {total}</span>
          </span>
          <span className="text-body-sm text-ink-muted">
            {plural(timeline.acceptingToday, ['принимает', 'принимают', 'принимают'])} сегодня
          </span>
        </p>
        {washing.length ? (
          <p className="inline-flex items-center gap-1.5 rounded-xs bg-wash-warning-soft px-2 py-1 text-caption font-medium text-wash-warning-ink">
            <Droplets aria-hidden="true" className="size-4" strokeWidth={2} />
            На мойке: {washing.map((l) => l.name).join(', ')}
          </p>
        ) : null}
        {soon ? (
          <p className="text-caption text-ink-muted">
            Ещё {soon} {plural(soon, ['мойка', 'мойки', 'моек'])} в ближайшие недели
          </p>
        ) : null}
      </div>
      <p className="max-w-[60ch] text-body-sm text-ink-muted">
        Несколько раз в год роддом закрывают на санитарную обработку («мойку»). В эти дни он не
        принимает — вас направят в другой. Даты присылают сами роддома.
      </p>
      <WashTimelineChart timeline={timeline} ownId={ownId} />
    </Frame>
  )
}

/** «Мои 14 дней»: отметки дел и записи дневника. Подписи без оценок и без «надо больше». */
export function ActivityPanel({
  activity,
  frame,
  size = 'wide',
}: {
  activity: Activity
  frame: HomeFrame
  size?: BentoSize
}) {
  const id = useId()
  const { tasksTotal, diaryTotal, streak, activeDays, days } = activity
  return (
    <Frame frame={frame} size={size} labelledBy={id}>
      <Head id={id} icon={<Sprout strokeWidth={1.75} />} title={`Мои ${days.length} дней`} />
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <p className="flex items-baseline gap-1.5">
          <span className="text-[2rem] leading-none font-bold tracking-[-0.02em] text-ink">
            {tasksTotal}
          </span>
          <span className="text-body-sm text-ink-muted">
            {plural(tasksTotal, ['дело', 'дела', 'дел'])} отмечено
          </span>
        </p>
        <p className="flex items-baseline gap-1.5">
          <span className="text-[2rem] leading-none font-bold tracking-[-0.02em] text-ink">
            {diaryTotal}
          </span>
          <span className="text-body-sm text-ink-muted">
            {plural(diaryTotal, ['запись', 'записи', 'записей'])} в дневнике
          </span>
        </p>
        {streak >= 2 ? (
          <p className="rounded-pill bg-accent-soft px-3 py-1 text-caption font-semibold text-accent-ink">
            {streak} {plural(streak, ['день', 'дня', 'дней'])} подряд
          </p>
        ) : activeDays ? (
          <p className="text-caption text-ink-muted">
            {activeDays} {plural(activeDays, ['день', 'дня', 'дней'])} с отметками
          </p>
        ) : null}
      </div>
      {tasksTotal + diaryTotal ? (
        <ActivityChart activity={activity} className="mt-auto" />
      ) : (
        <p className="mt-auto text-body-sm text-ink-muted">
          Здесь появятся ваши отметки: отмечайте дела дня и пишите в дневник — без оценок, просто
          для себя.
        </p>
      )}
    </Frame>
  )
}

/** Путь до ПДР — кольцо и триместры. Только беременность с датой (решает вызывающий). */
export function DuePanel({
  due,
  frame,
  size = 'square',
}: {
  due: NonNullable<HomeExtras['due']>
  frame: HomeFrame
  size?: BentoSize
}) {
  const id = useId()
  return (
    <Frame frame={frame} size={size} labelledBy={id}>
      <Head id={id} icon={<CalendarDays strokeWidth={1.75} />} title="Путь до ПДР" />
      <DueRing countdown={due.countdown} dueDay={due.day} className="mt-auto" />
    </Frame>
  )
}

/** «Неделя впереди»: семь дней с метками событий, мойки и ПДР. */
export function WeekPanel({
  week,
  frame,
  size = 'wide',
}: {
  week: WeekStripDay[]
  frame: HomeFrame
  size?: BentoSize
}) {
  const id = useId()
  const events = week.reduce((s, d) => s + d.events, 0)
  return (
    <Frame frame={frame} size={size} labelledBy={id}>
      <Head
        id={id}
        icon={<CalendarDays strokeWidth={1.75} />}
        title="Неделя впереди"
        link={{ href: '/sobytiya', label: 'События' }}
      />
      <p className="text-body-sm text-ink-muted">
        {events
          ? `${events} ${plural(events, ['событие', 'события', 'событий'])} за 7 дней`
          : 'Ближайшие 7 дней без событий — можно отдохнуть'}
      </p>
      <WeekStrip days={week} className="mt-auto" />
    </Frame>
  )
}

/** Ближайшая своя запись с обратным отсчётом; нет записи — вход в «Мои записи». */
export function RecordPanel({
  record,
  today,
  recordsCount,
  frame,
  size = 'square',
}: {
  record: NextRecord | null
  today: string
  recordsCount: number
  frame: HomeFrame
  size?: BentoSize
}) {
  const id = useId()
  return (
    <Frame frame={frame} size={size} labelledBy={id}>
      <Head id={id} icon={<CalendarCheck strokeWidth={1.75} />} title="Ближайшая запись" />
      {record ? (
        <div className="mt-auto flex flex-col gap-1">
          <p className="text-title font-bold text-ink">{relativeDay(today, record.day)}</p>
          <Link
            href={record.href}
            className="text-body-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
          >
            {record.title}
          </Link>
          <p className="text-caption text-ink-muted tabular-nums">
            {formatDayLong(record.day)}, {record.startsAt.slice(11, 16)}
          </p>
        </div>
      ) : (
        <div className="mt-auto flex flex-col gap-1">
          <p className="text-body-sm text-ink-muted">
            {recordsCount
              ? `${recordsCount} ${plural(recordsCount, ['запись', 'записи', 'записей'])}, ближайших нет`
              : 'Экскурсии в роддом и мероприятия'}
          </p>
          <Link href="/kabinet/zapisi" className={cn(moreLink, 'my-0 self-start')}>
            Мои записи
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      )}
    </Frame>
  )
}
