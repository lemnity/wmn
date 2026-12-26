import { ChevronRight, MessageCircleQuestion } from 'lucide-react'
import Link from 'next/link'

import { formatDayLong, formatMonth, weekdayShort } from '@/data/dates'
import { moodLabel, type DiaryEntryView } from '@/data/diary'

import { EmptyState } from '../ui/EmptyState'

function firstLine(text: string): string {
  const line = text.split('\n').find((l) => l.trim()) ?? ''
  return line.length > 140 ? `${line.slice(0, 140).trimEnd()}…` : line
}

function weekLabel(entry: DiaryEntryView): string | null {
  if (!entry.week) return null
  return entry.phase === 'postpartum' ? `${entry.week} неделя после родов` : `${entry.week} неделя`
}

type Day = { date: string; entries: DiaryEntryView[] }
type Month = { key: string; title: string; days: Day[] }

/** Записи (уже по убыванию даты) → месяцы → дни. */
export function groupDiary(entries: DiaryEntryView[]): Month[] {
  const months: Month[] = []
  for (const e of entries) {
    const key = e.date.slice(0, 7)
    let month = months.at(-1)
    if (!month || month.key !== key) {
      month = {
        key,
        title: formatMonth(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1),
        days: [],
      }
      months.push(month)
    }
    let day = month.days.at(-1)
    if (!day || day.date !== e.date) {
      day = { date: e.date, entries: [] }
      month.days.push(day)
    }
    day.entries.push(e)
  }
  return months
}

/**
 * Лента дневника (screens.md 3.12): месяцы, внутри — дни. Слева листок дня (число крупно и день недели),
 * справа записи дня строками: первая строка текста, неделя и настроение словом — отдельными подписями.
 * У дня — якорь #day-YYYY-MM-DD для календаря. В тихом режиме недели скрыты.
 */
export function DiaryFeed({
  entries,
  quiet,
  today,
}: {
  entries: DiaryEntryView[]
  quiet: boolean
  today?: string
}) {
  if (!entries.length) {
    return (
      <EmptyState
        title="Пока пусто"
        description="Здесь будут ваши записи. Можно писать по слову в день: никто, кроме вас, их не увидит."
      />
    )
  }
  return (
    <div className="flex flex-col gap-6">
      {groupDiary(entries).map((month) => (
        <section key={month.key} aria-labelledby={`m-${month.key}`} className="flex flex-col gap-2">
          <h2 id={`m-${month.key}`} className="px-4 text-body-sm font-semibold text-ink">
            {month.title}
          </h2>
          <ol className="overflow-hidden rounded-lg bg-surface">
            {month.days.map((day) => (
              <li
                key={day.date}
                id={`day-${day.date}`}
                className="relative flex scroll-mt-24 gap-1 pl-3 target:bg-accent-soft/60 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-0 not-first:before:h-px not-first:before:bg-line"
              >
                <span
                  aria-hidden="true"
                  className="flex w-11 shrink-0 flex-col items-center pt-3 leading-none"
                >
                  <span className="font-display text-title-sm font-semibold text-accent tabular-nums">
                    {Number(day.date.slice(8, 10))}
                  </span>
                  <span className="mt-1 text-caption text-ink-muted">{weekdayShort(day.date)}</span>
                </span>
                <ul className="flex min-w-0 flex-1 flex-col">
                  {day.entries.map((e) => {
                    const week = quiet ? null : weekLabel(e)
                    const mood = moodLabel(e.mood)
                    return (
                      <li
                        key={e.id}
                        className="relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-3 not-first:before:h-px not-first:before:bg-line"
                      >
                        <Link
                          href={`/kabinet/dnevnik/${e.id}`}
                          className="flex min-h-tap-lg items-center gap-3 rounded-sm py-3 pr-4 pl-3 transition-colors duration-200 ease-calm hover:bg-surface-sunken"
                        >
                          <span className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="sr-only">{formatDayLong(day.date, today)}. </span>
                            <span className="line-clamp-2 text-body-sm text-ink">
                              {firstLine(e.body) || 'Без текста'}
                            </span>
                            {week || mood || e.askDoctor ? (
                              <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-caption text-ink-muted">
                                {week ? <span>{week}</span> : null}
                                {mood ? <span>{mood}</span> : null}
                                {e.askDoctor ? (
                                  <span className="inline-flex items-center gap-1">
                                    <MessageCircleQuestion
                                      aria-hidden="true"
                                      className="size-4 text-accent"
                                      strokeWidth={1.75}
                                    />
                                    Спросить врача
                                  </span>
                                ) : null}
                              </span>
                            ) : null}
                          </span>
                          <ChevronRight
                            aria-hidden="true"
                            className="size-5 shrink-0 text-ink-muted"
                          />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
