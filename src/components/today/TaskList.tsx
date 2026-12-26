'use client'

import { ExternalLink, ListChecks } from 'lucide-react'
import Link from 'next/link'
import { useId, useOptimistic, useState, useTransition } from 'react'

import { BentoIcon } from '../ui/Bento'
import { Checkbox } from '../ui/Checkbox'
import { cn } from '../ui/cn'

export type TaskItem = { id: string; text: string; note?: string; link?: string; done: boolean }

/**
 * «Дела на сегодня»: отметка сразу видна (optimistic), сохраняется server action.
 * Без onToggle (превью в /kit) отметки живут только в состоянии страницы.
 * Всё отмечено — «Всё на сегодня. Отдыхайте.», без конфетти (art-direction 8).
 * variant="card" — содержимое бенто-карточки на ПК (home.md 9.2): иконка, заголовок, список без подложки.
 */
export function TaskList({
  tasks,
  onToggle,
  variant = 'group',
}: {
  tasks: TaskItem[]
  onToggle?: (taskId: number, done: boolean) => Promise<{ ok: boolean }>
  variant?: 'group' | 'card'
}) {
  const titleId = useId()
  const card = variant === 'card'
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

  const count = (
    <span className="text-caption text-ink-muted tabular-nums" aria-live="polite">
      {doneCount} из {optimistic.length}
    </span>
  )

  return (
    <section
      id={card ? undefined : 'tasks'}
      aria-labelledby={titleId}
      className={cn('flex flex-col', card ? 'gap-4' : 'scroll-mt-20 gap-2')}
    >
      {card ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <BentoIcon icon={<ListChecks strokeWidth={1.75} />} />
            {count}
          </div>
          <h2 id={titleId} className="text-title-sm font-bold text-ink">
            Дела на сегодня
          </h2>
        </div>
      ) : (
        <div className="flex items-baseline justify-between px-4">
          <h2 id={titleId} className="text-body-sm font-semibold">
            Дела на сегодня
          </h2>
          {count}
        </div>
      )}
      <ul className={card ? '-mx-2' : 'overflow-hidden rounded-md bg-surface'}>
        {optimistic.map((task) => (
          <li
            key={task.id}
            className={cn(
              'relative flex items-start gap-2 pr-2 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:h-px not-first:before:bg-line',
              card ? 'pl-2 not-first:before:left-12' : 'pl-4 not-first:before:left-14',
            )}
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
      <div aria-live="polite" className={cn('text-caption text-ink-muted empty:hidden', !card && 'px-4')}>
        {failed
          ? 'Не получилось сохранить отметку. Проверьте интернет и попробуйте ещё раз.'
          : optimistic.length > 0 && doneCount === optimistic.length
            ? 'Всё на сегодня. Отдыхайте.'
            : null}
      </div>
    </section>
  )
}
