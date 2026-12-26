import { ChevronRight, CircleCheck } from 'lucide-react'
import Link from 'next/link'
import { useId, type ReactNode } from 'react'

import { formatDayLong } from '@/data/dates'
import type { EventView } from '@/data/events'
import type { NextRecord } from '@/data/homeStats'
import { plural } from '@/data/labels'
import type { Activity, WashTimeline, WeekStripDay } from '@/lib/homeCharts'

import { EventRibbon, relativeDay } from '../today/HomeEvents'
import { BentoPanel, type BentoSize, type BentoTone } from '../ui/Bento'
import { cn } from '../ui/cn'
import { SectionTitle } from '../ui/SectionTitle'
import { ActivityChart } from './ActivityChart'
import { WashTimelineChart } from './WashTimelineChart'
import { WeekStrip } from './WeekStrip'

export { relativeDay }

/**
 * bento — блок ПК-сетки (BentoPanel); card — группа «молоко» на мобильной; plain — прямо на фоне
 * экрана, без подложки (строки и ленты не надо заворачивать в карточку).
 */
export type HomeFrame = 'bento' | 'card' | 'plain'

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
        'flex flex-col gap-4',
        frame === 'card' && 'rounded-lg bg-surface p-5',
        className,
      )}
    >
      {children}
    </section>
  )
}

const moreLink =
  'inline-flex min-h-tap shrink-0 items-center gap-0.5 text-body-sm font-medium text-accent underline-offset-4 hover:underline'

/**
 * Таймлайн санитарных дней: одна строка-итог («сегодня принимают все 3 роддома», когда ближайшие
 * санитарные дни), ниже — строка на роддом с чипом «сегодня» и тонкой дорожкой.
 * Гостю — главное преимущество сервиса; вошедшей — ещё и метка её ПДР.
 */
export function TimelinePanel({
  timeline,
  ownId,
  frame,
  title = 'Кто принимает сегодня',
}: {
  timeline: WashTimeline
  ownId?: string | null
  frame: HomeFrame
  title?: string
}) {
  const id = useId()
  const total = timeline.lanes.length
  if (!total) return null
  const accepting = timeline.acceptingToday
  const nextStart = timeline.lanes
    .map((l) => l.nextWashing?.startsAt)
    .filter((d): d is string => Boolean(d))
    .sort()[0]
  const headline =
    accepting === total
      ? total === 1
        ? 'Сегодня роддом принимает'
        : `Сегодня принимают все ${total} ${plural(total, ['роддом', 'роддома', 'роддомов'])}`
      : accepting === 0
        ? 'Сегодня у всех роддомов санитарные дни'
        : `Сегодня ${plural(accepting, ['принимает', 'принимают', 'принимают'])} ${accepting} из ${total} ${total === 1 ? 'роддома' : 'роддомов'}`
  return (
    <Frame frame={frame} size="full" labelledBy={id} className="min-h-0">
      <SectionTitle
        id={id}
        action={{ href: '/roddoma', label: frame === 'bento' ? 'Все роддома' : 'Роддома' }}
        description="На санитарные дни роддом закрывают на 2–4 недели для плановой санобработки, роды в это время не принимают."
      >
        {title}
      </SectionTitle>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm">
        <span className="inline-flex items-center gap-2 font-semibold text-ink">
          <CircleCheck aria-hidden="true" className="size-5 text-done" strokeWidth={2} />
          {headline}
        </span>
        {nextStart ? (
          <span className="text-ink-muted">
            Ближайшие санитарные дни начнутся {formatDayLong(nextStart, nextStart)}
          </span>
        ) : null}
      </p>
      <WashTimelineChart timeline={timeline} ownId={ownId} className="-mx-3" />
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
  const { tasksTotal, diaryTotal, streak, days } = activity
  const summary = [
    `${tasksTotal} ${plural(tasksTotal, ['дело отмечено', 'дела отмечено', 'дел отмечено'])}`,
    `${diaryTotal} ${plural(diaryTotal, ['запись', 'записи', 'записей'])} в дневнике`,
  ].join(', ')
  return (
    <Frame frame={frame} size={size} labelledBy={id}>
      <SectionTitle
        id={id}
        description={
          tasksTotal + diaryTotal
            ? `${summary}${streak >= 2 ? `. ${streak} ${plural(streak, ['день', 'дня', 'дней'])} подряд с отметками` : ''}.`
            : 'Отмечайте дела дня и пишите в дневник: здесь будет видно, как прошли две недели. Без оценок, просто для себя.'
        }
      >
        {`Мои ${days.length} дней`}
      </SectionTitle>
      <ActivityChart activity={activity} className="mt-auto" />
    </Frame>
  )
}

/**
 * «Ближайшие дни»: полоса недели (события, мойка своего роддома, ПДР) и лента событий по датам.
 * Одна секция вместо двух карточек. Без полосы — только лента (гость).
 */
export function DaysPanel({
  events,
  week,
  today,
  frame,
  size = 'wide',
  title = 'Ближайшие дни',
  allCount,
}: {
  events: EventView[]
  week?: WeekStripDay[]
  today?: string
  frame: HomeFrame
  size?: BentoSize
  title?: string
  /** Всего событий в афише — для ссылки «Все 6». */
  allCount?: number
}) {
  const id = useId()
  const more = allCount && allCount > events.length ? `Все ${allCount}` : 'Афиша'
  return (
    <Frame frame={frame} size={size} labelledBy={id}>
      <SectionTitle id={id} action={{ href: '/sobytiya', label: more }}>
        {title}
      </SectionTitle>
      {week?.length ? <WeekStrip days={week} /> : null}
      {events.length ? (
        <EventRibbon events={events} today={today} />
      ) : (
        <p className="text-body-sm text-ink-muted">
          В ближайшие две недели событий рядом нет. Новые даты появятся в афише.
        </p>
      )}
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
      <SectionTitle id={id} size="sm">
        Ближайшая запись
      </SectionTitle>
      {record ? (
        <div className="mt-auto flex flex-col gap-1">
          <p className="font-display text-title font-semibold text-ink first-letter:uppercase">
            {relativeDay(today, record.day)}
          </p>
          <Link
            href={record.href}
            className="text-body-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
          >
            {record.title}
          </Link>
          <p className="text-caption text-ink-muted tabular-nums">
            {formatDayLong(record.day, record.day)}, {record.startsAt.slice(11, 16)}
          </p>
        </div>
      ) : (
        <div className="mt-auto flex flex-col gap-1">
          <p className="text-body-sm text-ink-muted">
            {recordsCount
              ? `${recordsCount} ${plural(recordsCount, ['запись', 'записи', 'записей'])}, ближайших нет`
              : 'Здесь появятся экскурсии в роддом и мероприятия, на которые вы записались'}
          </p>
          <Link href="/kabinet/zapisi" className={cn(moreLink, 'self-start')}>
            Мои записи
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      )}
    </Frame>
  )
}
