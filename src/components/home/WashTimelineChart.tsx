import Link from 'next/link'
import type { CSSProperties } from 'react'

import { formatDayRange } from '@/data/dates'
import { monthShort, shiftDay, type TimelineLane, type WashTimeline } from '@/lib/homeCharts'

import { cn } from '../ui/cn'

const pct = (x: number) => `${(x * 100).toFixed(3)}%`

/** «9 янв» — короткая дата. */
function dayShort(day: string): string {
  return `${Number(day.slice(8, 10))} ${monthShort(day)}`
}

/** «9–22 янв» или «25 янв – 7 фев». */
function rangeShort(start: string, end: string): string {
  const a = Number(start.slice(8, 10))
  const b = Number(end.slice(8, 10))
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${a}–${b} ${monthShort(end)}`
    : `${dayShort(start)} – ${dayShort(end)}`
}

/** Штриховка санитарных дней: персик/терракота из токенов, не красный и не «грязный» песочный. */
const hatch =
  'bg-[repeating-linear-gradient(-45deg,var(--color-closure)_0_2px,color-mix(in_oklab,var(--color-closure)_38%,transparent)_2px_4.5px)] shadow-[inset_0_0_0_1px_var(--color-closure)]'

/**
 * Колонки широкой раскладки: роддом (название, ниже чип «сегодня» и ближайшие даты) | дорожка.
 * Одни и те же у оси, строк и слоя с линией «сегодня», поэтому всё совпадает по вертикали.
 * Уже @3xl — дорожка уходит во всю ширину под текст строки.
 */
const cols = 'grid grid-cols-1 gap-x-6 @3xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]'

/** Вторая строка под названием: ближайшие санитарные дни или когда роддом снова принимает. */
function laneNote(lane: TimelineLane, to: string) {
  if (lane.nextWashing) {
    return (
      <>
        <span aria-hidden="true" className={cn('h-2 w-3.5 shrink-0 rounded-[3px]', hatch)} />
        <span className="truncate">
          санитарные дни {rangeShort(lane.nextWashing.startsAt, lane.nextWashing.endsAt)}
        </span>
      </>
    )
  }
  if (lane.washingToday) {
    return (
      <span className="truncate">
        снова принимает с {dayShort(shiftDay(lane.washingToday.endsAt, 1))}
      </span>
    )
  }
  return <span className="truncate">без санитарных дней до {dayShort(to)}</span>
}

/**
 * Таймлайн санитарных дней роддомов (home.md 10.1). Строка на роддом — ссылка целиком:
 * название, чип «сегодня» (принимает / санитарные дни до …), тонкая дорожка на ~12 недель,
 * где санитарные дни — штрихованный персиковый отрезок. Месяцы подписаны сверху, «сегодня» — одна
 * тонкая линия с датой снизу (дата один раз). ПДР — пунктир и мягкое окно ±2 недели.
 * Смысл всегда несёт текст строки, дорожка — для диктора скрыта.
 * Тихий режим сюда не попадает: таймлайн не показываем вовсе (решает экран).
 */
export function WashTimelineChart({
  timeline,
  ownId,
  className,
}: {
  timeline: WashTimeline
  /** Свой роддом — пометка «ваш». */
  ownId?: string | null
  className?: string
}) {
  const { lanes, ticks, todayOffset, due, today, to } = timeline
  const todayStyle = { left: pct(todayOffset) } as CSSProperties
  const dueStyle = due ? ({ left: pct(due.offset) } as CSSProperties) : undefined
  const bandStyle = due
    ? ({ left: pct(due.windowOffset), width: pct(due.windowWidth) } as CSSProperties)
    : undefined
  // Подпись «сегодня» у левого края начинается от линии, у правого — заканчивается на ней.
  const todayAlign = todayOffset > 0.75 ? '-translate-x-full' : '-translate-x-[0.75px]'
  // ПДР рядом с «сегодня» — подпись ПДР уходит строкой ниже, чтобы не наезжать.
  const dueBelow = due ? Math.abs(due.offset - todayOffset) < 0.22 : false
  const monthTicks = ticks.filter((t) => t.offset < 0.95)

  return (
    <div className={cn('@container relative', className)}>
      {/* Ось месяцев: короткая засечка и подпись от начала месяца */}
      <div aria-hidden="true" className={cn(cols, 'px-3')}>
        <span className="hidden @3xl:block" />
        <div className="relative h-5">
          {monthTicks.map((t) => (
            <span
              key={t.day}
              className="absolute top-0 border-l border-line-strong pl-1.5 text-caption leading-4 text-ink-muted"
              style={{ left: pct(t.offset) }}
            >
              {t.label}
            </span>
          ))}
        </div>
      </div>

      <div className="relative">
        {/* Широкая раскладка: «сегодня» и ПДР — сплошные линии через все строки */}
        <div
          aria-hidden="true"
          className={cn(cols, 'pointer-events-none absolute inset-0 z-10 hidden px-3 @3xl:grid')}
        >
          <span />
          <div className="relative">
            <span
              className="absolute -top-1 -bottom-1 w-[1.5px] -translate-x-1/2 rounded-pill bg-ink"
              style={todayStyle}
            />
            {due ? (
              <span
                className="absolute -top-1 -bottom-1 w-0 -translate-x-1/2 border-l-[1.5px] border-dashed border-accent"
                style={dueStyle}
              />
            ) : null}
          </div>
        </div>

        <ul className="flex flex-col">
          {lanes.map((lane, i) => {
            const own = ownId === lane.id
            const closed = lane.washingToday
            return (
              <li key={lane.id}>
                <Link
                  href={`/roddoma/${lane.slug}`}
                  className={cn(
                    cols,
                    'group items-center gap-y-2.5 rounded-md px-3 py-3 transition-colors duration-200 ease-calm hover:bg-accent-soft/60 focus-visible:bg-accent-soft/60 @3xl:py-2',
                  )}
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex min-w-0 items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={cn(
                            'truncate text-body-sm leading-snug text-ink group-hover:text-accent',
                            own ? 'font-semibold' : 'font-medium',
                          )}
                        >
                          {lane.name}
                        </span>
                        {own ? (
                          <span className="shrink-0 rounded-xs bg-accent-soft px-1.5 text-caption leading-5 font-medium text-accent-ink">
                            ваш
                          </span>
                        ) : null}
                      </span>
                      {/* Чип «сегодня»: цвет — подсказка, смысл в словах */}
                      {closed ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-pill bg-closure-soft px-2 py-0.5 text-caption leading-snug font-medium whitespace-nowrap text-closure-ink tabular-nums">
                          <span aria-hidden="true" className="size-2 rounded-full bg-closure" />
                          <span className="sr-only">Сегодня: </span>
                          Санитарные дни до {dayShort(closed.endsAt)}
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-pill bg-done-soft px-2 py-0.5 text-caption leading-snug font-medium whitespace-nowrap text-ink">
                          <span aria-hidden="true" className="size-2 rounded-full bg-done" />
                          <span className="sr-only">Сегодня: </span>
                          Принимает
                        </span>
                      )}
                    </span>
                    <span className="flex min-w-0 items-center gap-1.5 text-caption leading-snug text-ink-muted tabular-nums">
                      {laneNote(lane, to)}
                    </span>
                  </span>

                  {/* Дорожка: тонкая линия, санитарные дни — штрихованный отрезок */}
                  <span aria-hidden="true" className="relative block h-5">
                    {monthTicks.map((t) => (
                      <span
                        key={t.day}
                        className="absolute inset-y-0.5 w-px bg-line"
                        style={{ left: pct(t.offset) }}
                      />
                    ))}
                    {due ? (
                      <span
                        className="absolute inset-y-0 rounded-xs bg-accent/12"
                        style={bandStyle}
                      />
                    ) : null}
                    {/* прошедшая неделя — бледнее */}
                    <span
                      className="absolute top-1/2 left-0 h-[3px] -translate-y-1/2 rounded-l-pill bg-line-strong opacity-50"
                      style={{ width: pct(todayOffset) }}
                    />
                    <span
                      className="absolute top-1/2 right-0 h-[3px] -translate-y-1/2 rounded-r-pill bg-line-strong"
                      style={{ left: pct(todayOffset) }}
                    />
                    {lane.segments.map((s, j) => (
                      <span
                        key={s.startsAt}
                        title={`Санитарные дни ${formatDayRange(s.startsAt, s.endsAt)}`}
                        className={cn(
                          'absolute top-1/2 z-[1] h-3 min-w-2 -translate-y-1/2 origin-left motion-safe:animate-bar-grow-x',
                          hatch,
                          s.cutStart ? 'rounded-l-none' : 'rounded-l-pill',
                          s.cutEnd ? 'rounded-r-none' : 'rounded-r-pill',
                        )}
                        style={{
                          left: pct(s.offset),
                          width: pct(s.width),
                          animationDelay: `${150 + (i * 2 + j) * 80}ms`,
                        }}
                      />
                    ))}
                    {/* Узкая раскладка: засечка «сегодня» на каждой дорожке */}
                    <span
                      className="absolute inset-y-0 z-[2] w-[1.5px] -translate-x-1/2 rounded-pill bg-ink @3xl:hidden"
                      style={todayStyle}
                    />
                    {due ? (
                      <span
                        className="absolute inset-y-0 z-[2] w-0 -translate-x-1/2 border-l-[1.5px] border-dashed border-accent @3xl:hidden"
                        style={dueStyle}
                      />
                    ) : null}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Подписи линий: дата «сегодня» один раз, ПДР */}
      <div aria-hidden="true" className={cn(cols, 'px-3')}>
        <span className="hidden @3xl:block" />
        <div
          className={cn(
            'relative text-caption leading-5 whitespace-nowrap tabular-nums',
            dueBelow ? 'h-10' : 'h-5',
          )}
        >
          <span
            className={cn('absolute top-0 font-semibold text-ink', todayAlign)}
            style={todayStyle}
          >
            сегодня, {dayShort(today)}
          </span>
          {due ? (
            <span
              className={cn(
                'absolute font-medium text-accent',
                dueBelow ? 'top-5' : 'top-0',
                due.offset > 0.8 ? '-translate-x-full' : '-translate-x-[0.75px]',
              )}
              style={dueStyle}
            >
              ПДР {dayShort(due.day)}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}
