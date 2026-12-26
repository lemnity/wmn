'use client'

import { useSyncExternalStore } from 'react'

import { Checkbox } from '../ui/Checkbox'
import { parseChecklist, readChecklist, subscribeChecklist, weekChecklistKey, writeChecklist } from './weekChecklistStore'

/** Чек-лист недели. Отметки — в localStorage этого телефона (обоснование в weekChecklistStore.ts). */
export function WeekChecklist({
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
    <section aria-labelledby="week-checklist" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between px-4">
        <h2 id="week-checklist" className="text-body-sm font-semibold">
          Чек-лист недели
        </h2>
        <span className="text-caption text-ink-muted tabular-nums" aria-live="polite">
          {count} из {items.length}
        </span>
      </div>
      <ul className="overflow-hidden rounded-md bg-surface">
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
      <p className="px-4 text-caption text-ink-muted">Отметки хранятся только на этом телефоне.</p>
    </section>
  )
}
