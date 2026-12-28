'use client'

import { Building2, ChevronRight, Phone, TriangleAlert } from 'lucide-react'
import Link from 'next/link'

import { Sheet } from '../ui/Sheet'
import { MATERNITY_PHONE_KEY, telHref } from './phone'

export type SavedMaternity = { phone: string; name?: string }

/**
 * Читает телефон выбранного роддома из localStorage `wmn:maternityPhone`.
 * Формат: строка с номером («+7 351 000-00-01») или JSON `{ "phone": "...", "name": "..." }`.
 */
export function readSavedMaternity(): SavedMaternity | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(MATERNITY_PHONE_KEY)
    if (!raw) return null
    const trimmed = raw.trim()
    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed) as Partial<SavedMaternity>
      return typeof parsed.phone === 'string' && parsed.phone
        ? { phone: parsed.phone, name: parsed.name }
        : null
    }
    return { phone: trimmed }
  } catch {
    return null
  }
}

const bigCall =
  'flex min-h-tap-lg w-full items-center justify-center gap-2 rounded-pill px-6 text-body-sm font-semibold transition-colors duration-200 ease-calm'

/**
 * Содержимое «Срочно»: 103, 112, свой роддом, ссылка на «Красные флаги».
 * Используется в листе (кнопка в шапке) и на офлайн-странице /srochno.
 */
export function UrgentActions({
  maternity,
  onNavigate,
  autoFocus = false,
}: {
  maternity: SavedMaternity | null
  /** Вызывается при переходе по внутренней ссылке (лист закрывается). */
  onNavigate?: () => void
  /** Помечает 103 как первый фокус в листе. */
  autoFocus?: boolean
}) {
  return (
    <div className="flex flex-col gap-3">
      <a
        href="tel:103"
        data-autofocus={autoFocus ? '' : undefined}
        className={`${bigCall} bg-urgent text-on-urgent shadow-urgent hover:bg-urgent-strong active:bg-urgent-strong`}
      >
        <Phone aria-hidden="true" className="size-5" strokeWidth={2} />
        Скорая — 103
      </a>
      <a
        href="tel:112"
        className={`${bigCall} border-2 border-urgent bg-surface text-urgent hover:bg-urgent-soft`}
      >
        <Phone aria-hidden="true" className="size-5" strokeWidth={2} />
        Единый номер — 112
      </a>

      {maternity ? (
        <a
          href={telHref(maternity.phone)}
          className="mt-2 flex min-h-tap-lg items-center gap-3 rounded-md border border-border bg-surface px-4 py-3 hover:bg-surface-sunken"
        >
          <Building2
            aria-hidden="true"
            className="size-6 shrink-0 text-accent"
            strokeWidth={1.75}
          />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-body font-medium text-ink">{maternity.name ?? 'Мой роддом'}</span>
            <span className="text-body-sm text-ink-muted tabular-nums">{maternity.phone}</span>
          </span>
          <Phone aria-hidden="true" className="size-5 shrink-0 text-accent" strokeWidth={1.75} />
        </a>
      ) : (
        <p className="mt-2 rounded-md bg-surface-sunken px-4 py-3 text-body-sm text-ink-muted">
          Выберите свой роддом в{' '}
          <Link
            href="/roddoma"
            onClick={onNavigate}
            className="font-medium text-accent underline underline-offset-2"
          >
            каталоге
          </Link>
          : его телефон появится здесь и будет доступен без интернета.
        </p>
      )}

      <Link
        href="/flagi"
        onClick={onNavigate}
        className="flex min-h-tap items-center gap-3 rounded-md px-1 py-2 text-urgent-ink"
      >
        <TriangleAlert aria-hidden="true" className="size-6 shrink-0" strokeWidth={1.75} />
        <span className="flex-1 text-body font-medium">Красные флаги: когда звонить</span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
      </Link>

      <p className="text-caption text-ink-muted">Звонок работает и без интернета.</p>
    </div>
  )
}

export function UrgentSheet({
  open,
  onClose,
  maternity,
}: {
  open: boolean
  onClose: () => void
  maternity: SavedMaternity | null
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      coverHeader
      title="Срочно"
      description="Сильная боль, кровь, подтекают воды или вам очень плохо — звоните сейчас. Ждать приёма не нужно."
    >
      <UrgentActions maternity={maternity} onNavigate={onClose} autoFocus />
    </Sheet>
  )
}
