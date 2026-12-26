import { addDays, daysBetween } from '@/data/dates'
import { plural } from '@/data/labels'

import { cn } from '../ui/cn'

const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']
const MONTHS_NOM = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]
const MONTHS_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

/** День недели с понедельника: 0 — пн … 6 — вс. */
function weekdayIndex(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7
}

/**
 * Календарная лента афиши: 4 недели с понедельника текущей, точка — мероприятие в этот день
 * (до трёх точек, дальше «+»). День с событиями — ссылка на его строку в списке (#day-…),
 * работает без JS. Описательно: без оценок, без красного; выходные — только подписью.
 */
export function EventCalendar({
  days,
  today,
  weeks = 4,
  className,
}: {
  /** Дни `YYYY-MM-DD` мероприятий, по одному на событие (повторы = несколько событий). */
  days: string[]
  today: string
  weeks?: number
  className?: string
}) {
  const start = addDays(today, -weekdayIndex(today))
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i))
  const counts = new Map<string, number>()
  for (const d of days) counts.set(d, (counts.get(d) ?? 0) + 1)
  const last = cells[cells.length - 1]
  const firstMonth = Number(start.slice(5, 7)) - 1
  const lastMonth = Number(last.slice(5, 7)) - 1
  const title =
    firstMonth === lastMonth
      ? MONTHS_NOM[firstMonth]
      : `${MONTHS_NOM[firstMonth]} и ${MONTHS_NOM[lastMonth].toLowerCase()}`
  const inRange = days.filter((d) => d >= today && d <= last).length

  return (
    <nav
      aria-label="Календарь мероприятий на четыре недели"
      className={cn('flex flex-col gap-3', className)}
    >
      <div className="flex flex-col gap-0.5">
        <p className="font-display text-title-sm font-semibold tracking-[-0.01em] text-ink">
          {title}
        </p>
        <p className="text-caption text-ink-muted tabular-nums">
          {inRange
            ? `${inRange} ${plural(inRange, ['событие', 'события', 'событий'])} за 4 недели`
            : 'За 4 недели событий нет'}
        </p>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} aria-hidden="true" className="pb-1 text-caption text-ink-muted">
            {w}
          </span>
        ))}
        {cells.map((day) => {
          const n = counts.get(day) ?? 0
          const past = daysBetween(today, day) < 0
          const isToday = day === today
          const d = Number(day.slice(8, 10))
          const body = (
            <>
              <span
                className={cn(
                  'font-display text-body-sm leading-none font-medium tabular-nums',
                  past ? 'text-ink-muted/70' : 'text-ink',
                )}
              >
                {d}
              </span>
              {d === 1 ? (
                <span className="text-caption leading-none text-ink-muted">
                  {MONTHS_GEN[Number(day.slice(5, 7)) - 1].slice(0, 3)}
                </span>
              ) : null}
              <span aria-hidden="true" className="flex h-1.5 items-center gap-0.5">
                {Array.from({ length: Math.min(n, 3) }, (_, i) => (
                  <span key={i} className="size-1.5 rounded-pill bg-viz-1" />
                ))}
              </span>
            </>
          )
          const base = cn(
            'flex min-h-[3.25rem] flex-col items-center justify-center gap-1 rounded-sm',
            isToday && 'ring-[1.5px] ring-ink ring-inset',
          )
          if (n > 0 && !past) {
            const label = `${d} ${MONTHS_GEN[Number(day.slice(5, 7)) - 1]}${isToday ? ', сегодня' : ''}: ${n} ${plural(n, ['мероприятие', 'мероприятия', 'мероприятий'])}`
            return (
              <a
                key={day}
                href={`#day-${day}`}
                aria-label={label}
                className={cn(
                  base,
                  'bg-accent-soft transition-colors duration-200 ease-calm hover:bg-accent-tint',
                )}
              >
                {body}
              </a>
            )
          }
          return (
            <span key={day} aria-hidden="true" className={base}>
              {body}
            </span>
          )
        })}
      </div>
    </nav>
  )
}
