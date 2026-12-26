'use client'

import { useActionState } from 'react'

import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

type State = { error?: string }

/**
 * «Укажите email» — для входа через VK без email (служебный адрес …@vk.invalid).
 * Email нужен для входа по коду и чеков об оплате.
 */
export function EmailForm({ action }: { action: (prev: State, formData: FormData) => Promise<State> }) {
  const [state, formAction, pending] = useActionState(action, {})
  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-lg bg-surface p-4">
      <Input
        label="Укажите email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        maxLength={254}
        hint="Чтобы входить по коду из письма и получать чеки. Рассылок не будет."
        error={state.error}
      />
      <Button type="submit" fullWidth loading={pending} loadingLabel="Сохраняем…">
        Сохранить email
      </Button>
    </form>
  )
}
