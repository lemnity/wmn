'use client'

import { useSyncExternalStore } from 'react'

import { MATERNITY_PHONE_KEY } from '../shell/phone'

/**
 * «Мой роддом» в localStorage `wmn:maternityPhone`. Пишем JSON `{ phone, name, slug }` —
 * этот формат читает readSavedMaternity в src/components/shell/UrgentSheet.tsx (лишнее поле slug он игнорирует).
 */
export type StoredMaternity = { phone: string; name?: string; slug?: string }

const EVENT = 'wmn:maternity-change'

function read(): string | null {
  try {
    return window.localStorage.getItem(MATERNITY_PHONE_KEY)
  } catch {
    return null
  }
}

function parse(raw: string | null): StoredMaternity | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed.startsWith('{')) return { phone: trimmed }
  try {
    const parsed = JSON.parse(trimmed) as Partial<StoredMaternity>
    return typeof parsed.phone === 'string' && parsed.phone
      ? { phone: parsed.phone, name: parsed.name, slug: parsed.slug }
      : null
  } catch {
    return null
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

/** Возвращает сырую строку: она стабильна между вызовами, поэтому подходит для useSyncExternalStore. */
export function useStoredMaternity(): StoredMaternity | null {
  const raw = useSyncExternalStore(subscribe, read, () => null)
  return parse(raw)
}

export function saveMaternity(value: StoredMaternity): boolean {
  try {
    window.localStorage.setItem(MATERNITY_PHONE_KEY, JSON.stringify(value))
    window.dispatchEvent(new Event(EVENT))
    return true
  } catch {
    return false
  }
}

export function clearMaternity(): void {
  try {
    window.localStorage.removeItem(MATERNITY_PHONE_KEY)
    window.dispatchEvent(new Event(EVENT))
  } catch {
    // приватный режим Safari: хранилище недоступно, сохранять нечего
  }
}
