'use client'

import { useActionState } from 'react'

import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

type State = { error?: string }

/** «Когда родился ребёнок?» — одна дата, по умолчанию сегодня. Будущую дату не примет и сервер. */
export function BirthDateForm({
  action,
  today,
}: {
  action: (prev: State, formData: FormData) => Promise<State>
  today: string
}) {
  const [state, formAction, pending] = useActionState(action, {})
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Input
        label="Когда родился ребёнок?"
        name="birthDate"
        type="date"
        required
        max={today}
        defaultValue={today}
        error={state.error}
        hint="Неделя после родов посчитается от этой даты. Изменить можно в профиле."
      />
      <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Сохраняем…">
        Перейти на этап после родов
      </Button>
    </form>
  )
}
