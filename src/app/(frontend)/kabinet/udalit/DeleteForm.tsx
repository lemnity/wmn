'use client'

import { CircleAlert, Trash2 } from 'lucide-react'
import { useActionState, useState } from 'react'

import { Button, Input } from '@/components/ui'

import type { DeleteFormState } from './actions'

export function DeleteForm({
  action,
  confirmWord,
}: {
  action: (prev: DeleteFormState, formData: FormData) => Promise<DeleteFormState>
  confirmWord: string
}) {
  const [state, formAction, pending] = useActionState(action, { error: null })
  const [value, setValue] = useState('')
  const ready = value.trim().toLowerCase() === confirmWord

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Input
        label={`Чтобы подтвердить, введите «${confirmWord}»`}
        name="confirm"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {state.error ? (
        <p role="alert" className="flex items-start gap-2 text-body-sm font-medium text-ink">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
          {state.error}
        </p>
      ) : null}
      {/* Не красная: красный — только «Срочно» и «Красные флаги» (rules.md 1.3). */}
      <Button
        type="submit"
        size="lg"
        fullWidth
        disabled={!ready}
        loading={pending}
        loadingLabel="Удаляем…"
        icon={<Trash2 aria-hidden="true" className="size-5" strokeWidth={2} />}
      >
        Удалить аккаунт и все данные
      </Button>
    </form>
  )
}
