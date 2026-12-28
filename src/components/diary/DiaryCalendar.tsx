import { ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'

import { formatMonth } from '@/data/dates'
import { plural } from '@/data/labels'

import { cn } from '../ui/cn'

/** Плотность записей дня: 0, 1, 2, 3 и больше — одна шкала лаванды, без оценок. */
const DENSITY = [
  'text-ink-muted',
  'bg-accent-soft font-semibold text-accent-ink',
  'bg-accent-tint font-semibold text-accent-ink',
  'bg-lavender font-semibold text-on-accent',
]

const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']
const MONTHS_PREP = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
]

/** `YYYY-MM` со сдвигом на n месяцев. */
export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/**
 * Календарь записей за месяц (art-direction-v4.md, «Визуализации»): сетка дней, точка — запись.
 * Описательная плотность (1, 2, 3+ точки), без оценок настроения и без цвета «хорошо/плохо».
 * День с записями — ссылка к нему в ленте. Месяц — в URL (?m=YYYY-MM). В тихом режиме не показываем.
 */
export function DiaryCalendar({
  month,
  today,
  counts,
  minMonth,
  hrefFor,
}: {
  /** `YYYY-MM` */
  month: string
  /** `YYYY-MM-DD` */
  today: string
  /** Записей по дням `YYYY-MM-DD`. */
  counts: Map<string, number>
  /** Самый ранний месяц с записями — дальше назад не листаем. */
  minMonth: string
  hrefFor: (month: string) => string
}) {
  const [y, m] = month.split('-').map(Number)
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ]
  const monthEntries = cells.reduce((sum, d) => sum + (d ? (counts.get(d) ?? 0) : 0), 0)
  const monthDays = cells.filter((d) => d && counts.get(d)).length
  const thisMonth = today.slice(0, 7)
  const prev = shiftMonth(month, -1)
  const next = shiftMonth(month, 1)
  const canPrev = prev >= minMonth
  const canNext = next <= thisMonth
  const navCls =
    'inline-flex size-tap items-center justify-center rounded-pill text-ink transition-colors duration-200 ease-calm hover:bg-surface-sunken'

  return (
    <section
      aria-labelledby="diary-cal-title"
      className="flex flex-col gap-3 rounded-lg bg-surface px-3 pt-3 pb-4"
    >
      <div className="flex items-center justify-between gap-2 pl-2">
        <div className="flex min-w-0 flex-col">
          <h2
            id="diary-cal-title"
            className="font-display text-title-sm font-medium tracking-[-0.01em] text-ink"
          >
            {formatMonth(y, m - 1)}
          </h2>
          <p className="text-caption text-ink-muted">
            {monthEntries
              ? `${monthEntries} ${plural(monthEntries, ['запись', 'записи', 'записей'])}, ${monthDays} ${plural(monthDays, ['день', 'дня', 'дней'])} с записями`
              : `В ${MONTHS_PREP[m - 1]} записей нет`}
          </p>
        </div>
        <nav aria-label="Месяцы" className="flex shrink-0">
          {canPrev ? (
            <Link
              href={hrefFor(prev)}
              className={navCls}
              aria-label="Предыдущий месяц"
              scroll={false}
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </Link>
          ) : (
            <span
              className={cn(navCls, 'pointer-events-none text-ink-muted/40')}
              aria-hidden="true"
            >
              <ChevronLeft className="size-5" />
            </span>
          )}
          {canNext ? (
            <Link
              href={hrefFor(next)}
              className={navCls}
              aria-label="Следующий месяц"
              scroll={false}
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </Link>
          ) : (
            <span
              className={cn(navCls, 'pointer-events-none text-ink-muted/40')}
              aria-hidden="true"
            >
              <ChevronRight className="size-5" />
            </span>
          )}
        </nav>
      </div>

      <div role="table" aria-labelledby="diary-cal-title" className="grid grid-cols-7 text-center">
        <div role="row" className="contents">
          {WEEKDAYS.map((w) => (
            <span key={w} role="columnheader" className="pb-1 text-caption text-ink-muted">
              {w}
            </span>
          ))}
        </div>
        {chunk(cells, 7).map((row, ri) => (
          <div role="row" key={ri} className="contents">
            {row.map((d, ci) => {
              if (!d) return <span key={`e-${ri}-${ci}`} role="cell" />
              const n = counts.get(d) ?? 0
              const isToday = d === today
              const future = d > today
              const num = Number(d.slice(8, 10))
              const body = (
                <>
                  <span
                    className={cn(
                      'inline-flex size-9 items-center justify-center rounded-pill text-body-sm tabular-nums',
                      isToday && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                      DENSITY[Math.min(n, 3)],
                      n === 0 && future && 'text-ink-muted/60',
                    )}
                  >
                    {num}
                  </span>
                </>
              )
              const label = `${num}${n ? `, ${n} ${plural(n, ['запись', 'записи', 'записей'])}` : ''}${isToday ? ', сегодня' : ''}`
              return (
                <span key={d} role="cell" className="flex justify-center">
                  {n > 0 ? (
                    <a
                      href={`#day-${d}`}
                      aria-label={label}
                      className="flex min-h-tap w-full max-w-12 flex-col items-center justify-center rounded-md transition-colors duration-200 ease-calm hover:bg-surface-sunken"
                    >
                      {body}
                    </a>
                  ) : (
                    <span className="flex min-h-tap w-full flex-col items-center justify-center">
                      {body}
                    </span>
                  )}
                </span>
              )
            })}
          </div>
        ))}
      </div>

      <p
        aria-hidden="true"
        className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-2 text-caption text-ink-muted"
      >
        Записей за день
        {[1, 2, 3].map((k) => (
          <span key={k} className="inline-flex items-center gap-1 tabular-nums">
            <span className={cn('inline-block size-4 rounded-pill', DENSITY[k])} />
            {k === 3 ? '3+' : k}
          </span>
        ))}
      </p>
    </section>
  )
}

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}
