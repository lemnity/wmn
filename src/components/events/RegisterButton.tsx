'use client'

import { useActionState } from 'react'

import type { RegisterState } from '@/app/(frontend)/sobytiya/[slug]/actions'

import { Button } from '../ui/Button'

/** Липкая кнопка «Записаться» (screens.md 3.13). Сервер сам решит, есть ли место. */
export function RegisterButton({ action }: { action: (prev: RegisterState) => Promise<RegisterState> }) {
  const [state, formAction, pending] = useActionState(action, { status: 'idle' } as RegisterState)
  return (
    <form action={formAction} className="flex flex-col gap-2">
      {state.status === 'error' ? (
        <p role="status" className="px-4 text-body-sm font-medium text-ink">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Записываем…">
        Записаться бесплатно
      </Button>
    </form>
  )
}
