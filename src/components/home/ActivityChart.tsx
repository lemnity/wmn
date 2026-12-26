import type { CSSProperties } from 'react'

import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import { barPercent, monthShort, type Activity } from '@/lib/homeCharts'

import { cn } from '../ui/cn'

function dayTitle(d: { day: string; tasks: number; diary: number }): string {
  const parts = [
    d.tasks ? `${d.tasks} ${plural(d.tasks, ['дело', 'дела', 'дел'])}` : 'дел не отмечено',
    d.diary ? `${d.diary} ${plural(d.diary, ['запись', 'записи', 'записей'])} в дневнике` : null,
  ].filter(Boolean)
  return `${formatDayLong(d.day)}: ${parts.join(', ')}`
}

/**
 * «Мои 14 дней» (home.md 10.2): столбик — отмеченные дела за день (акцент), точка под базовой
 * линией — была запись в дневнике (голубой, другая форма — не только цвет). Это счёт отметок,
 * а не оценка: без «мало/много», без целей и красного. Столбики ≤ 24px, скругление 4px только
 * сверху, рост от базовой линии (motion-safe). Для диктора — таблица по дням.
 */
export function ActivityChart({ activity, className }: { activity: Activity; className?: string }) {
  const { days, scaleMax } = activity
  const firstDay = days[0]?.day
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div aria-hidden="true" className="flex flex-col">
        {/* Столбики */}
        <div className="flex h-24 items-end gap-0.5 border-b border-line">
          {days.map((d, i) => {
            const h = barPercent(d.tasks, scaleMax)
            return (
              <div
                key={d.day}
                title={dayTitle(d)}
                className="flex h-full flex-1 items-end justify-center"
              >
                {h ? (
                  <span
                    className={cn(
                      'w-full max-w-6 origin-bottom rounded-t-[4px] motion-safe:animate-bar-grow',
                      d.isToday ? 'bg-accent' : 'bg-accent/70',
                    )}
                    style={{ height: `${h}%`, animationDelay: `${i * 30}ms` } as CSSProperties}
                  />
                ) : null}
              </div>
            )
          })}
        </div>
        {/* Точки дневника */}
        <div className="flex h-4 items-center gap-0.5">
          {days.map((d) => (
            <div key={d.day} className="flex flex-1 justify-center">
              {d.diary ? (
                <span className="size-2 rounded-pill bg-secondary ring-2 ring-surface" />
              ) : null}
            </div>
          ))}
        </div>
        {/* Подписи дней через один (от сегодня назад), сегодня — жирно */}
        <div className="flex gap-0.5 text-[0.75rem] leading-4 text-ink-muted tabular-nums">
          {days.map((d, i) => (
            <span
              key={d.day}
              className={cn('flex-1 text-center', d.isToday && 'font-bold text-ink')}
            >
              {(days.length - 1 - i) % 2 === 0 ? Number(d.day.slice(8, 10)) : ''}
            </span>
          ))}
        </div>
      </div>

      <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted">
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-t-[3px] bg-accent" />
          отмеченные дела
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2 rounded-pill bg-secondary" />
          запись в дневнике
        </li>
        {firstDay ? (
          <li className="ml-auto">
            с {Number(firstDay.slice(8, 10))} {monthShort(firstDay)}
          </li>
        ) : null}
      </ul>

      {/* sr-only на самой таблице не работает (таблица не сжимается) — прячем обёртку */}
      <div className="sr-only">
        <table>
          <caption>Отмеченные дела и записи дневника за {days.length} дней</caption>
          <thead>
            <tr>
              <th scope="col">День</th>
              <th scope="col">Дела</th>
              <th scope="col">Записи в дневнике</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <th scope="row">
                  {formatDayLong(d.day)}
                  {d.isToday ? ' (сегодня)' : ''}
                </th>
                <td>{d.tasks}</td>
                <td>{d.diary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
