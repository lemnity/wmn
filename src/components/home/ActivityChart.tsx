import { formatDayLong } from '@/data/dates'
import { plural } from '@/data/labels'
import { activityLevel, monthShort, weekdayOf, type Activity } from '@/lib/homeCharts'

import { cn } from '../ui/cn'

/** Заливка клетки по числу отмеченных дел: один тон шалфея, светлее → темнее (последовательная шкала). */
const LEVEL = ['bg-viz-track', 'bg-done/35', 'bg-done/65', 'bg-done'] as const

function dayTitle(d: { day: string; tasks: number; diary: number }): string {
  const parts = [
    d.tasks ? `${d.tasks} ${plural(d.tasks, ['дело', 'дела', 'дел'])}` : 'дел не отмечено',
    d.diary ? `${d.diary} ${plural(d.diary, ['запись', 'записи', 'записей'])} в дневнике` : null,
  ].filter(Boolean)
  return `${formatDayLong(d.day)}: ${parts.join(', ')}`
}

/**
 * «Мои 14 дней» (art-direction-v4, «Визуализации»): две недели клетками, как листок календаря.
 * Клетка — отмеченные дела за день (ступени одного тона), лавандовая точка в углу — была запись
 * в дневнике (другая форма и цвет — не только цвет). Под клеткой — число месяца, сегодня обведено.
 * Это счёт отметок, а не оценка: без целей, «мало/много» и красного. Без анимации появления.
 * Для диктора — таблица по дням.
 */
export function ActivityChart({ activity, className }: { activity: Activity; className?: string }) {
  const { days } = activity
  const first = days[0]?.day
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <ol aria-hidden="true" className="grid grid-cols-7 gap-x-1.5 gap-y-2">
        {days.map((d) => (
          <li key={d.day} title={dayTitle(d)} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                'relative block aspect-square w-full max-w-11 rounded-[10px]',
                LEVEL[activityLevel(d.tasks)],
                d.isToday && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
              )}
            >
              {d.diary ? (
                <span className="absolute -top-1 -right-1 size-3 rounded-pill bg-accent ring-2 ring-surface" />
              ) : null}
            </span>
            <span
              className={cn(
                'text-caption leading-tight tabular-nums',
                d.isToday ? 'font-semibold text-ink' : 'text-ink-muted',
              )}
            >
              {d.isToday ? 'сег.' : Number(d.day.slice(8, 10))}
            </span>
          </li>
        ))}
      </ol>

      <div
        aria-hidden="true"
        className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-ink-muted"
      >
        <span className="flex items-center gap-1.5">
          дела за день
          {LEVEL.map((c, i) => (
            <span
              key={c}
              className={cn('size-3 rounded-[4px]', c)}
              title={i === 3 ? '3 и больше' : String(i)}
            />
          ))}
          <span>0–3+</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-pill bg-accent" />
          запись в дневнике
        </span>
        {first ? (
          <span className="ml-auto">
            с {Number(first.slice(8, 10))} {monthShort(first)}, {weekdayOf(first)}
          </span>
        ) : null}
      </div>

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
