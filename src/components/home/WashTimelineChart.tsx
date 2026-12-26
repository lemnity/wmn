import Link from 'next/link'
import { Fragment, type CSSProperties } from 'react'

import { formatDayLong, formatDayRange } from '@/data/dates'
import { monthShort, type TimelineLane, type WashTimeline } from '@/lib/homeCharts'

import { cn } from '../ui/cn'

const pct = (x: number) => `${(x * 100).toFixed(3)}%`

/** «9 апр» — короткая подпись метки на оси. */
function dayShort(day: string): string {
  return `${Number(day.slice(8, 10))} ${monthShort(day)}`
}

/** «19–21 фев» — короткая подпись отрезка санитарных дней прямо на дорожке. */
function rangeShort(start: string, end: string): string {
  const a = Number(start.slice(8, 10))
  const b = Number(end.slice(8, 10))
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${a}–${b} ${monthShort(end)}`
    : `${dayShort(start)} – ${dayShort(end)}`
}

function laneCaption(lane: TimelineLane): string {
  // Год не пишем: окно таймлайна — ближайшие недели, «19 февраля 2027» только шумит.
  if (lane.washingToday)
    return `Санитарные дни до ${formatDayLong(lane.washingToday.endsAt, lane.washingToday.endsAt)}`
  // Даты ближайших санитарных дней подписаны прямо на дорожке — здесь не дублируем.
  return 'Принимает сейчас'
}

/**
 * Таймлайн санитарных дней роддомов (home.md 10.1): дорожка на роддом, санитарные дни — песочный отрезок
 * (wash-тон, не красный), «сегодня» — сплошная вертикаль, ПДР — пунктир и мягкое окно ±2 недели.
 * Рисунок — HTML по процентам (резиновый от 320px), для диктора — таблица того же содержания.
 * Подписи — текстовыми токенами, цвет несёт только отрезок (dataviz: текст не в цвете серии).
 * Тихий режим сюда не попадает: таймлайн не показываем вовсе (решает экран).
 */
export function WashTimelineChart({
  timeline,
  ownId,
  className,
}: {
  timeline: WashTimeline
  /** Свой роддом — дорожка с пометкой «ваш». */
  ownId?: string | null
  className?: string
}) {
  const { lanes, ticks, todayOffset, due } = timeline
  // Число на плашке: одно «сегодня» без даты непонятно (какой это день?).
  const { today } = timeline
  const todayStyle = { left: pct(todayOffset) } as CSSProperties
  const dueStyle = due ? ({ left: pct(due.offset) } as CSSProperties) : undefined
  const bandStyle = due
    ? ({ left: pct(due.windowOffset), width: pct(due.windowWidth) } as CSSProperties)
    : undefined

  // Общие для каждой дорожки слои: сетка месяцев, окно ПДР, «сегодня», ПДР.
  const overlays = (
    <>
      {ticks.map((t) => (
        <span
          key={t.day}
          className="absolute inset-y-0 w-px bg-line"
          style={{ left: pct(t.offset) }}
        />
      ))}
      {due ? (
        <span className="absolute inset-y-0 rounded-xs bg-accent/20" style={bandStyle} />
      ) : null}
      <span
        className="absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 rounded-pill bg-ink"
        style={todayStyle}
      />
      {due ? (
        <span
          className="absolute inset-y-0 z-10 w-0 -translate-x-1/2 border-l-[1.5px] border-dashed border-ink-muted"
          style={dueStyle}
        />
      ) : null}
    </>
  )

  return (
    <div className={cn('@container flex flex-col gap-3', className)}>
      <div className="flex flex-col gap-2">
        {/* Ось: месяцы, «сегодня», ПДР. Подпись «сегодня» начинается от линии (у левого края не вылезает). */}
        <div aria-hidden="true" className="grid @xl:grid-cols-[15rem_1fr] @xl:gap-4">
          <span className="hidden @xl:block" />
          <div className="relative h-5 text-caption text-ink-muted tabular-nums">
            {/* Подпись месяца сразу правее «сегодня» прячем — её перекрыла бы плашка; линия сетки остаётся */}
            {ticks
              .filter((t) => t.offset - todayOffset > 0.17 || t.offset < todayOffset - 0.06)
              .filter((t) => !due || Math.abs(t.offset - due.offset) > 0.09)
              .filter((t) => t.offset < 0.95)
              .map((t) => (
                <span
                  key={t.day}
                  className="absolute top-0 pl-1 leading-5"
                  style={{ left: pct(t.offset) }}
                >
                  {t.label}
                </span>
              ))}
            <span
              className="absolute top-0 z-10 -translate-x-px rounded-r-pill bg-ink pr-2 pl-1.5 text-[0.6875rem] leading-5 font-semibold text-canvas"
              style={todayStyle}
            >
              сегодня, {dayShort(today)}
            </span>
            {due ? (
              <span
                className={cn(
                  'absolute top-0 z-10 rounded-pill border border-line-strong bg-surface px-1.5 text-[0.6875rem] leading-[1.125rem] font-semibold whitespace-nowrap text-ink',
                  due.offset > 0.85 ? '-translate-x-full' : '-translate-x-1/2',
                )}
                style={dueStyle}
              >
                ПДР {dayShort(due.day)}
              </span>
            ) : null}
          </div>
        </div>

        <ul className="flex flex-col gap-3 @xl:gap-2">
          {lanes.map((lane) => {
            const own = ownId === lane.id
            return (
              <li
                key={lane.id}
                className="grid gap-1 @xl:grid-cols-[15rem_1fr] @xl:items-center @xl:gap-4"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <Link
                      href={`/roddoma/${lane.slug}`}
                      className={cn(
                        'min-w-0 text-body-sm leading-snug text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink',
                        own ? 'font-semibold' : 'font-medium',
                      )}
                    >
                      {lane.name}
                    </Link>
                    {own ? (
                      <span className="shrink-0 rounded-xs bg-accent-soft px-1.5 text-caption font-medium text-accent-ink">
                        ваш
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'text-caption leading-snug',
                      lane.washingToday ? 'font-medium text-wash-warning-ink' : 'text-ink-muted',
                    )}
                  >
                    {laneCaption(lane)}
                  </span>
                  {/* Узкий экран: подпись на дорожке не помещается (вылезала за край и наезжала на «сегодня»),
                      поэтому даты санитарных дней — строкой под названием. С @xl — снова прямо на дорожке. */}
                  {lane.segments.length ? (
                    <span className="text-caption leading-snug font-medium text-wash-warning-ink tabular-nums @xl:hidden">
                      санитарные дни{' '}
                      {lane.segments.map((s) => rangeShort(s.startsAt, s.endsAt)).join(', ')}
                    </span>
                  ) : null}
                </div>
                <div aria-hidden="true" className="relative h-8">
                  {overlays}
                  {/* Дорожка: «принимает» — спокойная подложка, санитарные дни — песочный отрезок */}
                  <span className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 rounded-pill bg-viz-track" />
                  {lane.segments.map((s) => {
                    // У правого края подпись встаёт слева от отрезка, иначе — справа.
                    const labelLeft = s.offset + s.width > 0.78
                    return (
                      <Fragment key={s.startsAt}>
                        <span
                          title={`Санитарные дни ${formatDayRange(s.startsAt, s.endsAt)}`}
                          className={cn(
                            'absolute top-1/2 z-[5] h-4 min-w-2 -translate-y-1/2 bg-wash-warning',
                            s.cutStart ? 'rounded-l-none' : 'rounded-l-[4px]',
                            s.cutEnd ? 'rounded-r-none' : 'rounded-r-[4px]',
                          )}
                          style={{ left: pct(s.offset), width: pct(s.width) }}
                        />
                        <span
                          className={cn(
                            'absolute top-1/2 z-[6] hidden -translate-y-1/2 rounded-xs @xl:block bg-surface px-1 text-[0.6875rem] leading-4 font-semibold whitespace-nowrap text-wash-warning-ink tabular-nums',
                            labelLeft ? '-translate-x-full -ml-1' : 'ml-1',
                          )}
                          style={{ left: pct(labelLeft ? s.offset : s.offset + s.width) }}
                        >
                          санитарные дни {rangeShort(s.startsAt, s.endsAt)}
                        </span>
                      </Fragment>
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Легенда: две метки и две линии, всегда с подписью — цвет не единственный носитель смысла */}
      <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted">
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-[3px] bg-wash-warning" />
          санитарные дни, роддом не принимает
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-pill bg-viz-track ring-1 ring-line-strong ring-inset" />
          принимает как обычно
        </li>
        {due ? (
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-[3px] bg-accent/20 ring-1 ring-accent/30 ring-inset" />
            ваш ПДР и две недели вокруг
          </li>
        ) : null}
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 rounded-pill bg-ink" />
          сегодня, {formatDayLong(today)}
        </li>
      </ul>

      {/* Текстовая альтернатива для диктора: то же самое таблицей */}
      {/* sr-only на самой таблице не работает (таблица не сжимается) — прячем обёртку */}
      <div className="sr-only">
        <table>
          <caption>
            Санитарные дни роддомов с {formatDayLong(timeline.from)} по {formatDayLong(timeline.to)}
            {due ? `, ваш ПДР — ${formatDayLong(due.day)}` : ''}
          </caption>
          <thead>
            <tr>
              <th scope="col">Роддом</th>
              <th scope="col">Сегодня</th>
              <th scope="col">Санитарные дни в эти месяцы</th>
            </tr>
          </thead>
          <tbody>
            {lanes.map((lane) => (
              <tr key={lane.id}>
                <th scope="row">
                  {lane.name}
                  {ownId === lane.id ? ' (ваш роддом)' : ''}
                </th>
                <td>
                  {lane.washingToday
                    ? `санитарные дни до ${formatDayLong(lane.washingToday.endsAt)}`
                    : 'принимает'}
                </td>
                <td>
                  {lane.segments.length
                    ? lane.segments.map((s) => formatDayRange(s.startsAt, s.endsAt)).join(', ')
                    : 'нет'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
