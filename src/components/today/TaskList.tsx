'use client'

import { ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { useOptimistic, useState, useTransition } from 'react'

import { Checkbox } from '../ui/Checkbox'

export type TaskItem = { id: string; text: string; note?: string; link?: string; done: boolean }

/**
 * «Задания на сегодня»: отметка сразу видна (optimistic), сохраняется server action.
 * Без onToggle (превью в /kit) отметки живут только в состоянии страницы.
 * Всё отмечено — «Всё на сегодня. Отдыхайте.», без конфетти (art-direction 8).
 */
export function TaskList({
  tasks,
  onToggle,
}: {
  tasks: TaskItem[]
  onToggle?: (taskId: number, done: boolean) => Promise<{ ok: boolean }>
}) {
  const [local, setLocal] = useState(tasks)
  const [optimistic, setOptimistic] = useOptimistic(
    onToggle ? tasks : local,
    (state: TaskItem[], change: { id: string; done: boolean }) =>
      state.map((t) => (t.id === change.id ? { ...t, done: change.done } : t)),
  )
  const [, startTransition] = useTransition()
  const [failed, setFailed] = useState(false)
  const doneCount = optimistic.filter((t) => t.done).length

  function toggle(id: string, done: boolean) {
    setFailed(false)
    if (!onToggle) {
      setLocal((prev) => prev.map((t) => (t.id === id ? { ...t, done } : t)))
      return
    }
    startTransition(async () => {
      setOptimistic({ id, done })
      const res = await onToggle(Number(id), done)
      if (!res.ok) setFailed(true)
    })
  }

  return (
    <section id="tasks" aria-labelledby="tasks-title" className="flex scroll-mt-20 flex-col gap-2">
      <div className="flex items-baseline justify-between px-4">
        <h2 id="tasks-title" className="text-body-sm font-semibold">
          Задания на сегодня
        </h2>
        <span className="text-caption text-ink-muted tabular-nums" aria-live="polite">
          {doneCount} из {optimistic.length}
        </span>
      </div>
      <ul className="overflow-hidden rounded-md bg-surface">
        {optimistic.map((task) => (
          <li
            key={task.id}
            className="relative flex items-start gap-2 pr-2 pl-4 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-14 not-first:before:h-px not-first:before:bg-line"
          >
            <Checkbox
              label={task.text}
              description={task.note}
              checked={task.done}
              onChange={(e) => toggle(task.id, e.currentTarget.checked)}
              className="flex-1 gap-4 py-3"
            />
            {task.link ? (
              task.link.startsWith('/') ? (
                <Link
                  href={task.link}
                  className="inline-flex size-tap shrink-0 items-center justify-center rounded-pill text-accent hover:bg-accent-soft"
                  aria-label={`Открыть: ${task.text}`}
                >
                  <ExternalLink aria-hidden="true" className="size-5" strokeWidth={1.75} />
                </Link>
              ) : (
                <a
                  href={task.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex size-tap shrink-0 items-center justify-center rounded-pill text-accent hover:bg-accent-soft"
                  aria-label={`Открыть: ${task.text}`}
                >
                  <ExternalLink aria-hidden="true" className="size-5" strokeWidth={1.75} />
                </a>
              )
            ) : null}
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="px-4 text-caption text-ink-muted empty:hidden">
        {failed
          ? 'Не получилось сохранить отметку. Проверьте интернет и попробуйте ещё раз.'
          : optimistic.length > 0 && doneCount === optimistic.length
            ? 'Всё на сегодня. Отдыхайте.'
            : null}
      </div>
    </section>
  )
}
