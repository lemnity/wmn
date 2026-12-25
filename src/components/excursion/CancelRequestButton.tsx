'use client'

import { useActionState, useState } from 'react'

import type { CancelState } from '@/app/(frontend)/kabinet/zapisi/actions'

import { Button } from '../ui/Button'

type Props = {
  id: string
  action: (prev: CancelState, formData: FormData) => Promise<CancelState>
}

/** Отмена новой заявки в два нажатия: случайный тап не должен снимать запись. */
export function CancelRequestButton({ id, action }: Props) {
  const [state, formAction, pending] = useActionState(action, { status: 'idle' } as CancelState)
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <Button variant="ghost" onClick={() => setConfirming(true)} className="-ml-4 self-start">
        Отменить заявку
      </Button>
    )
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <p className="text-body-sm text-ink">Отменить заявку? Место освободится для другой семьи.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="secondary" loading={pending} loadingLabel="Отменяем…">
          Да, отменить
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
          Оставить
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
