'use client'

import { Check } from 'lucide-react'
import { useState, useTransition } from 'react'

import type { MaternityRef } from '@/data/today'

import { clearMaternity, saveMaternity } from '../catalog/savedMaternity'
import { cn } from '../ui/cn'
import { Notice } from '../ui/Notice'

/**
 * «Мой роддом»: сохраняется в профиле (предупреждение о санитарных днях) и в localStorage
 * `wmn:maternityPhone` — телефон в «Срочно» без интернета (формат savedMaternity.ts).
 */
export function MaternityPicker({
  maternities,
  currentId,
  action,
}: {
  maternities: MaternityRef[]
  currentId: string | null
  action: (id: number | null) => Promise<{ ok: boolean; maternity: MaternityRef | null }>
}) {
  const [selected, setSelected] = useState(currentId)
  const [status, setStatus] = useState<'saved' | 'cleared' | 'failed' | null>(null)
  const [pending, startTransition] = useTransition()

  function choose(id: string | null) {
    const prev = selected
    setSelected(id)
    setStatus(null)
    startTransition(async () => {
      const res = await action(id === null ? null : Number(id))
      if (!res.ok) {
        setSelected(prev)
        setStatus('failed')
        return
      }
      if (res.maternity?.phone) saveMaternity({ phone: res.maternity.phone, name: res.maternity.name, slug: res.maternity.slug })
      else clearMaternity()
      setStatus(id === null ? 'cleared' : 'saved')
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <ul role="radiogroup" aria-label="Мой роддом" aria-busy={pending} className="overflow-hidden rounded-lg bg-surface">
        {maternities.map((m) => {
          const active = selected === m.id
          return (
            <li
              key={m.id}
              className="relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-4 not-first:before:h-px not-first:before:bg-line"
            >
              <button
                type="button"
                role="radio"
                aria-checked={active}
                disabled={pending}
                onClick={() => choose(m.id)}
                className={cn(
                  'flex min-h-tap-lg w-full items-center gap-4 px-4 py-3 text-left transition-colors duration-200 ease-calm hover:bg-surface-sunken disabled:cursor-wait',
                  active && 'bg-accent-soft',
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body-sm font-medium text-ink">{m.name}</span>
                  {m.phone ? <span className="text-caption text-ink-muted">{m.phone}</span> : null}
                </span>
                {active ? <Check aria-hidden="true" className="size-5 shrink-0 text-accent" strokeWidth={2} /> : null}
              </button>
            </li>
          )
        })}
      </ul>

      {selected ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => choose(null)}
          className="inline-flex min-h-tap items-center self-center px-4 text-body-sm font-semibold text-accent underline underline-offset-4"
        >
          Убрать выбор
        </button>
      ) : null}

      <div aria-live="polite" className="empty:hidden">
        {status === 'saved' ? (
          <Notice tone="success">Готово. Телефон роддома добавлен в «Срочно» и работает без интернета.</Notice>
        ) : status === 'cleared' ? (
          <Notice tone="info">Роддом не выбран. Выбрать можно здесь или в карточке роддома.</Notice>
        ) : status === 'failed' ? (
          <Notice tone="info">Не получилось сохранить. Проверьте интернет и попробуйте ещё раз.</Notice>
        ) : null}
      </div>
    </div>
  )
}
