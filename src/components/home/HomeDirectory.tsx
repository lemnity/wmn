import { Building2, Newspaper, Ticket, UsersRound } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import type { TimelineLane } from '@/lib/homeCharts'

import { CountUp } from '../ui/CountUp'
import { cn } from '../ui/cn'

type Row = {
  href: string
  icon: ReactNode
  value: number
  noun: string
  /** Что внутри раздела, простыми словами. */
  meaning: ReactNode
  /** Рядом с числом: полоса статуса роддомов. */
  badge?: ReactNode
  tint: Tint
}

type Tint = 'sage' | 'peach' | 'lavender' | 'sky'

/**
 * Матовые плитки: свой мягкий оттенок у каждого раздела, иконка в круглой подложке того же тона.
 * Только токены через color-mix — в тёмной теме оттенки ложатся на сливу сами. Классы целиком, чтобы их видел Tailwind.
 */
const TINTS: Record<Tint, { tile: string; badge: string }> = {
  sage: {
    tile: 'bg-[color-mix(in_oklab,var(--color-sage)_14%,var(--color-surface))] hover:bg-[color-mix(in_oklab,var(--color-sage)_24%,var(--color-surface))]',
    badge: 'bg-[color-mix(in_oklab,var(--color-sage)_30%,var(--color-surface))] text-done',
  },
  peach: {
    tile: 'bg-[color-mix(in_oklab,var(--color-peach)_22%,var(--color-surface))] hover:bg-[color-mix(in_oklab,var(--color-peach)_34%,var(--color-surface))] dark:bg-[color-mix(in_oklab,var(--color-peach)_13%,var(--color-surface))] dark:hover:bg-[color-mix(in_oklab,var(--color-peach)_20%,var(--color-surface))]',
    badge: 'bg-[color-mix(in_oklab,var(--color-peach)_48%,var(--color-surface))] text-path',
  },
  lavender: {
    tile: 'bg-[color-mix(in_oklab,var(--color-lavender)_10%,var(--color-surface))] hover:bg-[color-mix(in_oklab,var(--color-lavender)_17%,var(--color-surface))]',
    badge: 'bg-[color-mix(in_oklab,var(--color-lavender)_20%,var(--color-surface))] text-accent',
  },
  sky: {
    tile: 'bg-[color-mix(in_oklab,var(--color-secondary)_12%,var(--color-surface))] hover:bg-[color-mix(in_oklab,var(--color-secondary)_19%,var(--color-surface))]',
    badge:
      'bg-[color-mix(in_oklab,var(--color-secondary)_18%,var(--color-surface))] text-secondary',
  },
}

/** «обновлены сегодня / вчера / 5 дней назад». */
function freshWhen(days: number): string {
  if (days === 0) return 'сегодня'
  if (days === 1) return 'вчера'
  return `${days} ${plural(days, ['день', 'дня', 'дней'])} назад`
}

/**
 * «Что есть в справочнике» на ПК-главной гостя: вместо шаблонных крупных цифр — строки-ссылки в разделы.
 * Плитки 2×2 одного размера: число + что за ним стоит. У роддомов — статус на сегодня
 * (принимают / санитарные дни) полоской на каждый роддом, цвет дублируется подписью. Плитки — кнопки-ссылки, без шеврона: кликабельность видна по рамке и наведению. Нулевые разделы скрыты. Только гостевая главная (не тихий режим).
 */
export function HomeDirectory({
  lanes,
  today,
  eventsCount,
  listingsCount,
  specialistsCount,
  freshDays,
  className,
}: {
  lanes: TimelineLane[]
  today: string
  eventsCount: number
  listingsCount: number
  specialistsCount: number
  /** Сколько дней назад роддома обновляли данные; null — подписи нет. */
  freshDays: number | null
  /** Место в сетке бенто (xl:col-start-1 …). */
  className?: string
}) {
  const closed = lanes.filter((l) => l.washingToday)
  const accepting = lanes.length - closed.length
  const firstClosed = closed[0]?.washingToday

  const hospitalMeaning =
    closed.length === 0
      ? 'Сегодня все принимают роды'
      : `${accepting} ${plural(accepting, ['принимает', 'принимают', 'принимают'])} роды, ${closed.length} на санитарных днях${
          closed.length === 1 && firstClosed
            ? ` до ${formatDayLong(firstClosed.endsAt, today)}`
            : ''
        }`

  const rows = (
    [
      {
        href: '/roddoma',
        icon: <Building2 strokeWidth={1.75} />,
        value: lanes.length,
        noun: plural(lanes.length, ['роддом', 'роддома', 'роддомов']),
        meaning: hospitalMeaning,
        tint: 'sage',
        badge: (
          <span aria-hidden="true" className="flex gap-1">
            {lanes.map((l) => (
              <span
                key={l.id}
                className={cn('h-1.5 w-4 rounded-pill', l.washingToday ? 'bg-viz-4' : 'bg-done')}
              />
            ))}
          </span>
        ),
      },
      {
        href: '/sobytiya',
        icon: <Ticket strokeWidth={1.75} />,
        value: eventsCount,
        noun: plural(eventsCount, ['событие', 'события', 'событий']),
        meaning: 'Курсы, лекции, экскурсии',
        tint: 'peach',
      },
      {
        href: '/specialisty',
        icon: <UsersRound strokeWidth={1.75} />,
        value: specialistsCount,
        noun: plural(specialistsCount, ['специалист', 'специалиста', 'специалистов']),
        meaning: 'Доулы, психологи, няни',
        tint: 'lavender',
      },
      {
        href: '/obyavleniya',
        icon: <Newspaper strokeWidth={1.75} />,
        value: listingsCount,
        noun: plural(listingsCount, ['объявление', 'объявления', 'объявлений']),
        meaning: 'Мамы отдают детские вещи',
        tint: 'sky',
      },
    ] satisfies Row[]
  ).filter((r) => r.value > 0)

  if (!rows.length) return null

  return (
    <section
      aria-labelledby="home-directory-title"
      className={cn(
        'col-span-full flex flex-col gap-3 rounded-lg bg-surface p-4 text-ink lg:p-5',
        className,
      )}
    >
      <h2 id="home-directory-title" className="sr-only">
        Что уже есть в справочнике
      </h2>
      <ul className="grid flex-1 auto-rows-fr grid-cols-2 gap-3">
        {rows.map((r) => (
          <li key={r.href} className="min-w-0">
            <Link
              href={r.href}
              className={cn(
                'group flex h-full min-h-tap-lg items-center gap-3.5 rounded-md px-3.5 py-3 transition-colors duration-200 ease-calm motion-reduce:transition-none',
                TINTS[r.tint].tile,
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex size-10 shrink-0 items-center justify-center rounded-full [&_svg]:size-5',
                  TINTS[r.tint].badge,
                )}
              >
                {r.icon}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="text-body leading-snug font-semibold">
                    <span className="font-display">
                      <CountUp value={r.value} />
                    </span>{' '}
                    {r.noun}
                  </span>
                  {r.badge}
                </span>
                <span className="text-caption leading-snug text-ink-muted">{r.meaning}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {freshDays === null ? null : (
        <p className="px-1 text-caption text-ink-muted">
          Данные вносят сами роддома, обновлены {freshWhen(freshDays)}
        </p>
      )}
    </section>
  )
}
