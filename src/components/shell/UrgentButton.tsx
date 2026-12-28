'use client'

import { Phone } from 'lucide-react'
import { useState } from 'react'

import { cn } from '../ui/cn'
import { readSavedMaternity, UrgentSheet, type SavedMaternity } from './UrgentSheet'

export type UrgentButtonProps = {
  /** compact — пилюля 44px в шапке; block — 56px на всю ширину («Сегодня», «Красные флаги»);
   *  side — 48px на всю ширину левой колонки ПК (v3.2: заметна, но не перетягивает внимание). */
  size?: 'compact' | 'block' | 'side'
  className?: string
}

/**
 * Кнопка «Срочно». Единственный залитый красный элемент интерфейса.
 * Открывает лист с 103/112 без перехода на другую страницу, без подтверждений.
 */
export function UrgentButton({ size = 'compact', className }: UrgentButtonProps) {
  const [open, setOpen] = useState(false)
  const [maternity, setMaternity] = useState<SavedMaternity | null>(null)

  return (
    <>
      <button
        type="button"
        data-urgent-trigger={size === 'compact' ? '' : undefined}
        aria-label="Срочно: вызвать скорую"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setMaternity(readSavedMaternity())
          setOpen(true)
        }}
        className={cn(
          'inline-flex shrink-0 items-center justify-center gap-2 rounded-pill bg-urgent font-semibold text-on-urgent shadow-urgent',
          'transition-[background-color,scale] duration-200 ease-calm hover:bg-urgent-strong active:bg-urgent-strong motion-safe:active:scale-[0.98]',
          size === 'compact'
            ? 'min-h-tap px-4 text-body-sm'
            : size === 'side'
              ? 'min-h-12 w-full px-6 text-body-sm'
              : 'min-h-tap-lg w-full px-6 text-body-sm',
          className,
        )}
      >
        <Phone aria-hidden="true" className="size-5" strokeWidth={2} />
        Срочно
      </button>
      <UrgentSheet open={open} onClose={() => setOpen(false)} maternity={maternity} />
    </>
  )
}
