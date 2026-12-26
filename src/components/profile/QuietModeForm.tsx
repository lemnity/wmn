'use client'

import { useFormStatus } from 'react-dom'
import { useRouter } from 'next/navigation'

import { Button } from '../ui/Button'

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
  const router = useRouter()
  return (
    <form action={action} className="flex flex-col gap-2">
      <Submit />
      <Button variant="ghost" size="lg" fullWidth onClick={() => router.back()}>
        Не сейчас
      </Button>
    </form>
  )
}
