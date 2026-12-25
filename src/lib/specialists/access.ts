/**
 * Кто видит контакты специалистов (продуктовое решение 26.12.2026, memory.md):
 * карточка открыта всем, телефон и ссылки — только с действующим «Доступом до родов».
 * Переключатель SPECIALISTS_CONTACTS_PAID='false' открывает контакты всем вошедшим.
 * Сервер решает это в field access коллекции specialists; UI лишь отражает результат.
 */

export type ContactsViewer = {
  loggedIn: boolean
  /** editor или admin: видят всё, чтобы проверять карточки. */
  isEditor: boolean
  /** Есть действующая запись в accesses. */
  hasAccess: boolean
}

/** По умолчанию контакты платные; открывает их только явное 'false' (или '0'). */
export function contactsPaidFromEnv(value: string | undefined): boolean {
  const v = (value ?? '').trim().toLowerCase()
  return !(v === 'false' || v === '0')
}

export function canSeeContacts(viewer: ContactsViewer, contactsPaid: boolean): boolean {
  if (!viewer.loggedIn) return false
  if (viewer.isEditor) return true
  return contactsPaid ? viewer.hasAccess : true
}

/** Что показать на месте контактов: сами контакты, «войдите» или пейволл. */
export type ContactsGate = 'open' | 'login' | 'paywall'

export function contactsGate(viewer: ContactsViewer, contactsPaid: boolean): ContactsGate {
  if (canSeeContacts(viewer, contactsPaid)) return 'open'
  return viewer.loggedIn ? 'paywall' : 'login'
}
