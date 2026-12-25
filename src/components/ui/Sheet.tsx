'use client'

import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { cn } from './cn'
import { IconButton } from './IconButton'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Стек открытых листов: клавиши обрабатывает только верхний. */
const openSheets: symbol[] = []

export type SheetProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children?: ReactNode
  /** Липкая зона внизу листа для главного действия. */
  footer?: ReactNode
  /**
   * Обычный лист не перекрывает шапку: кнопка «Срочно» остаётся видимой и доступной с клавиатуры
   * (art-direction 7). Лист «Срочно» передаёт `coverHeader` и ложится поверх всего.
   */
  coverHeader?: boolean
  className?: string
}

/**
 * Нижний лист (модальный диалог).
 * - фокус уходит внутрь и не выходит наружу (Tab/Shift+Tab по кругу; исключение — кнопка «Срочно» в шапке);
 * - Esc и тап по подложке закрывают;
 * - после закрытия фокус возвращается на элемент, который открыл лист;
 * - появление — fade + сдвиг 8px через @starting-style, при reduced-motion анимации отключены глобально.
 * Открывать только по действию пользователя (open=false при SSR).
 */
export function Sheet({ open, onClose, title, description, children, footer, coverHeader = false, className }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    if (!panel) return

    const token = Symbol('sheet')
    openSheets.push(token)
    const previouslyFocused = document.activeElement as HTMLElement | null
    const root = document.documentElement
    const prevOverflow = root.style.overflow
    root.style.overflow = 'hidden'

    const first = panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel.querySelector<HTMLElement>(FOCUSABLE)
    ;(first ?? panel).focus()

    const getCycle = () => {
      const inside = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (coverHeader) return inside
      const urgent = document.querySelector<HTMLElement>('[data-urgent-trigger]')
      return urgent ? [urgent, ...inside] : inside
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (openSheets[openSheets.length - 1] !== token) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const cycle = getCycle()
      if (cycle.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const firstEl = cycle[0]
      const lastEl = cycle[cycle.length - 1]
      const active = document.activeElement as HTMLElement | null
      const outside = !active || !cycle.includes(active)
      if (event.shiftKey && (active === firstEl || outside)) {
        event.preventDefault()
        lastEl.focus()
      } else if (!event.shiftKey && (active === lastEl || outside)) {
        event.preventDefault()
        firstEl.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      const index = openSheets.indexOf(token)
      if (index >= 0) openSheets.splice(index, 1)
      if (openSheets.length === 0) root.style.overflow = prevOverflow
      previouslyFocused?.focus?.()
    }
  }, [open, coverHeader])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 flex flex-col justify-end',
        coverHeader ? 'top-0 z-[70]' : 'top-[calc(4rem+env(safe-area-inset-top))] z-40',
      )}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40 transition-opacity duration-200 ease-calm starting:opacity-0"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'relative mx-auto flex max-h-[calc(100%-1rem)] w-full max-w-[480px] flex-col rounded-t-xl bg-surface text-ink shadow-sheet',
          'transition-[opacity,translate] duration-200 ease-calm starting:translate-y-2 starting:opacity-0',
          'focus:outline-none',
          className,
        )}
      >
        <div aria-hidden="true" className="mx-auto mt-2 h-1 w-10 rounded-pill bg-line" />
        <div className="flex items-start gap-2 px-gutter pt-2">
          <div className="min-w-0 flex-1 pt-2">
            <h2 id={titleId} className="text-title-sm font-semibold">
              {title}
            </h2>
            {description ? (
              <div id={descId} className="mt-1 text-body-sm text-ink-muted">
                {description}
              </div>
            ) : null}
          </div>
          <IconButton label="Закрыть" icon={<X className="size-6" strokeWidth={1.75} />} onClick={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-gutter pt-4 pb-4">{children}</div>
        {footer ? (
          <div className="border-t border-line px-gutter pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{footer}</div>
        ) : (
          <div aria-hidden="true" className="pb-[env(safe-area-inset-bottom)]" />
        )}
      </div>
    </div>,
    document.body,
  )
}
