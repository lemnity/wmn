'use client'

import { useFormStatus } from 'react-dom'
import { Button, ButtonLink } from '../ui/Button'

function Submit() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" variant="secondary" size="lg" fullWidth loading={pending}>
      Включить тихий режим
    </Button>
  )
}

/** Одно нажатие: «Включить тихий режим» (secondary) и «Не сейчас» (ghost). Без подтверждений. */
export function QuietModeForm({ action }: { action: () => Promise<void> }) {
  return (
    <form action={action} className="flex flex-col gap-2">
      <Submit />
      {/* Ссылка, а не history.back: при прямом входе на экран «назад» некуда. */}
      <ButtonLink href="/kabinet" variant="ghost" size="lg" fullWidth>
        Не сейчас
      </ButtonLink>
    </form>
  )
}
