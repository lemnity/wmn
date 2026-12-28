'use client'

import { useSyncExternalStore } from 'react'

import {
  parseChecklist,
  readChecklist,
  subscribeChecklist,
  weekChecklistKey,
  writeChecklist,
} from '@/components/today/weekChecklistStore'
import { Checkbox } from '@/components/ui/Checkbox'
import { cn } from '@/components/ui/cn'
import { SectionTitle } from '@/components/ui/SectionTitle'

/**
 * Дела недели строками. Над списком — полоска из сегментов по числу дел: отмеченное дело
 * красит свой сегмент шалфеем (движение только в ответ на отметку, motion-safe).
 * Отметки — в localStorage этого устройства (обоснование в weekChecklistStore.ts).
 */
export function WeekTasks({
  phase,
  week,
  items,
}: {
  phase: string
  week: number
  items: { id: string; text: string }[]
}) {
  const key = weekChecklistKey(phase, week)
  const raw = useSyncExternalStore(
    subscribeChecklist,
    () => readChecklist(key),
    () => null,
  )
  const done = parseChecklist(raw)
  const count = items.filter((i) => done.has(i.id)).length

  return (
    <section aria-labelledby="week-tasks" className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-4 px-1">
        <SectionTitle id="week-tasks">Дела недели</SectionTitle>
        <p className="shrink-0 text-body-sm text-ink-muted tabular-nums" aria-live="polite">
          <span className="font-semibold text-ink">{count}</span> из {items.length}
        </p>
      </div>
      <div aria-hidden="true" className="flex gap-1 px-1">
        {items.map((item) => (
          <span
            key={item.id}
            className={cn(
              'h-1.5 flex-1 rounded-pill motion-safe:transition-colors motion-safe:duration-300',
              done.has(item.id) ? 'bg-done' : 'bg-viz-track',
            )}
          />
        ))}
      </div>
      <ul className="overflow-hidden rounded-lg bg-surface">
        {items.map((item) => (
          <li
            key={item.id}
            className="relative px-4 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-14 not-first:before:h-px not-first:before:bg-line"
          >
            <Checkbox
              label={item.text}
              checked={done.has(item.id)}
              onChange={(e) => {
                const next = new Set(done)
                if (e.currentTarget.checked) next.add(item.id)
                else next.delete(item.id)
                writeChecklist(key, next)
              }}
              className="gap-4 py-3"
            />
          </li>
        ))}
      </ul>
      <p className="px-1 text-caption text-ink-muted">Отметки видны только на этом устройстве.</p>
    </section>
  )
}
