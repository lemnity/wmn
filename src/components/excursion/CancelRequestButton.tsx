'use client'

import { useActionState, useState } from 'react'

import type { CancelState } from '@/app/(frontend)/kabinet/zapisi/actions'

import { Button } from '../ui/Button'

type Props = {
  id: string
  action: (prev: CancelState, formData: FormData) => Promise<CancelState>
  /** Подписи для других записей (мероприятия); по умолчанию — заявка на экскурсию. */
  labels?: { start: string; confirm: string; yes?: string; keep?: string; pending?: string }
}

const DEFAULT_LABELS = {
  start: 'Отменить заявку',
  confirm: 'Отменить заявку? Место освободится для другой семьи.',
}

/** Отмена записи в два нажатия: случайный тап не должен снимать запись. */
export function CancelRequestButton({ id, action, labels = DEFAULT_LABELS }: Props) {
  const [state, formAction, pending] = useActionState(action, { status: 'idle' } as CancelState)
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <Button variant="ghost" onClick={() => setConfirming(true)} className="-ml-4 self-start">
        {labels.start}
      </Button>
    )
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <p className="text-body-sm text-ink">{labels.confirm}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="secondary" loading={pending} loadingLabel={labels.pending ?? 'Отменяем…'}>
          {labels.yes ?? 'Да, отменить'}
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
          {labels.keep ?? 'Оставить'}
        </Button>
      </div>
      {state.status === 'error' ? (
        <p role="status" className="text-caption font-medium text-ink">
          {state.message}
        </p>
      ) : null}
    </form>
  )
}
