'use client'

import { Check, Maximize2, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useOptimistic, useState, useTransition } from 'react'

import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'

export type DoctorQuestion = { id: string; text: string; dateLabel: string }

type WakeLockSentinelLike = { release: () => Promise<void> }

/**
 * «Вопросы врачу» (screens.md 3.12): список к приёму, отметка «Спросила» (снимает «Спросить врача»
 * с записи), режим «Показать на приёме» — крупный шрифт и экран не гаснет (Wake Lock, если есть).
 */
export function DoctorQuestions({
  questions,
  onAsked,
}: {
  questions: DoctorQuestion[]
  onAsked: (entryId: number, asked: boolean) => Promise<{ ok: boolean }>
}) {
  const [list, removeOptimistic] = useOptimistic(questions, (state: DoctorQuestion[], id: string) =>
    state.filter((q) => q.id !== id),
  )
  const [, startTransition] = useTransition()
  const [presenting, setPresenting] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!presenting) return
    let lock: WakeLockSentinelLike | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } }
    nav.wakeLock
      ?.request('screen')
      .then((l) => {
        lock = l
      })
      .catch(() => {})
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresenting(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      void lock?.release().catch(() => {})
    }
  }, [presenting])

  if (!list.length) {
    return (
      <EmptyState
        title="Вопросов пока нет"
        description="Отметьте «Спросить врача» в записи — вопрос появится здесь."
      />
    )
  }

  if (presenting) {
    return (
      <div role="dialog" aria-modal="true" aria-label="Вопросы к врачу" className="fixed inset-0 z-[60] overflow-y-auto bg-surface px-gutter py-6">
        <div className="mx-auto flex max-w-[640px] flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-title font-semibold tracking-[-0.02em]">Вопросы к врачу</h2>
            <Button variant="secondary" onClick={() => setPresenting(false)} icon={<X aria-hidden="true" className="size-5" />}>
              Закрыть
            </Button>
          </div>
          <ol className="flex list-decimal flex-col gap-6 pl-8">
            {list.map((q) => (
              <li key={q.id} className="text-[1.5rem] leading-[2.125rem] text-ink whitespace-pre-line">
                {q.text}
              </li>
            ))}
          </ol>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="overflow-hidden rounded-lg bg-surface">
        {list.map((q) => (
          <li
            key={q.id}
            className="relative flex items-start gap-3 px-4 py-3 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-4 not-first:before:h-px not-first:before:bg-line"
          >
            <Link href={`/kabinet/dnevnik/${q.id}`} className="flex min-w-0 flex-1 flex-col">
              <span className="line-clamp-3 text-body text-ink whitespace-pre-line">{q.text || 'Без текста'}</span>
              <span className="text-caption text-ink-muted">{q.dateLabel}</span>
            </Link>
            <Button
              variant="secondary"
              icon={<Check aria-hidden="true" className="size-4" strokeWidth={2} />}
              onClick={() =>
                startTransition(async () => {
                  setFailed(false)
                  removeOptimistic(q.id)
                  const res = await onAsked(Number(q.id), true)
                  if (!res.ok) setFailed(true)
                })
              }
            >
              Спросила
            </Button>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="px-4 text-caption text-ink-muted empty:hidden">
        {failed ? 'Не получилось сохранить отметку. Попробуйте ещё раз.' : null}
      </p>
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        onClick={() => setPresenting(true)}
        icon={<Maximize2 aria-hidden="true" className="size-5" strokeWidth={1.75} />}
      >
        Показать на приёме
      </Button>
    </div>
  )
}
