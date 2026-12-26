'use client'

import { Trash2 } from 'lucide-react'
import { useState } from 'react'

import { Button } from '../ui/Button'

/** Удаление бланка с подтверждением: вместе с ним удаляются файл и показатели этого бланка. */
export function DeleteDocumentForm({
  id,
  action,
}: {
  id: string
  action: (formData: FormData) => Promise<void>
}) {
  const [confirm, setConfirm] = useState(false)
  const icon = <Trash2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
  if (!confirm) {
    return (
      <Button variant="ghost" fullWidth icon={icon} onClick={() => setConfirm(true)}>
        Удалить бланк
      </Button>
    )
  }
  return (
    <form action={action} className="flex flex-col gap-3 rounded-lg bg-surface p-4">
      <input type="hidden" name="id" value={id} />
      <p className="text-body-sm text-ink">
        Удалить бланк вместе с файлом и показателями с него? Вернуть их не получится.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setConfirm(false)}>
          Оставить
        </Button>
        <Button type="submit" variant="ghost" icon={icon}>
          Удалить
        </Button>
      </div>
    </form>
  )
}
