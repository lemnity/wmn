import { ChevronRight, MessageCircleQuestion } from 'lucide-react'
import Link from 'next/link'

import { formatDayLong, weekdayShort } from '@/data/dates'
import { moodLabel, type DiaryEntryView } from '@/data/diary'

import { EmptyState } from '../ui/EmptyState'

function firstLine(text: string): string {
  const line = text.split('\n').find((l) => l.trim()) ?? ''
  return line.length > 90 ? `${line.slice(0, 90).trimEnd()}…` : line
}

function weekLabel(entry: DiaryEntryView): string | null {
  if (!entry.week) return null
  return entry.phase === 'postpartum' ? `${entry.week}-я неделя после родов` : `неделя ${entry.week}`
}

/**
 * Лента дневника по датам (screens.md 3.12): день крупно, неделя, первая строка, настроение словом.
 * В тихом режиме недели в подписях скрыты.
 */
export function DiaryFeed({ entries, quiet, today }: { entries: DiaryEntryView[]; quiet: boolean; today: string }) {
  if (!entries.length) {
    return (
      <EmptyState
        title="Пока пусто"
        description="Здесь будут ваши записи. Можно писать по слову в день: никто, кроме вас, их не увидит."
      />
    )
  }
  return (
    <ul className="overflow-hidden rounded-md bg-surface">
      {entries.map((e) => {
        const meta = [formatDayLong(e.date, today), weekdayShort(e.date), quiet ? null : weekLabel(e), moodLabel(e.mood)]
          .filter(Boolean)
          .join(' · ')
        return (
          <li
            key={e.id}
            className="relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-18 not-first:before:h-px not-first:before:bg-line"
          >
            <Link
              href={`/kabinet/dnevnik/${e.id}`}
              className="flex min-h-tap-lg items-center gap-4 px-4 py-3 transition-colors duration-200 ease-calm hover:bg-surface-sunken"
            >
              <span aria-hidden="true" className="w-10 shrink-0 text-center text-title font-bold text-accent tabular-nums">
                {Number(e.date.slice(8, 10))}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body-sm font-medium text-ink">{firstLine(e.body) || 'Без текста'}</span>
                <span className="text-caption text-ink-muted">{meta}</span>
              </span>
              {e.askDoctor ? (
                <MessageCircleQuestion aria-label="Спросить врача" className="size-5 shrink-0 text-accent" strokeWidth={1.75} />
              ) : null}
              <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
