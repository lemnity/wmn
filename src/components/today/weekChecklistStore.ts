/**
 * Отметки чек-листа недели — только на этом устройстве (localStorage).
 * Почему не task-completions: там обязательная связь с daily-tasks, а пункты чек-листа —
 * элементы массива pregnancy-weeks; без смены схемы их туда не положить. К тому же это
 * не нужно серверу: меньше данных о здоровье на сервере (rules.md 2.1).
 */

export const WEEK_CHECKLIST_PREFIX = 'wmn:week-checklist:'
const EVENT = 'wmn:week-checklist-change'

export function weekChecklistKey(phase: string, week: number): string {
  return `${WEEK_CHECKLIST_PREFIX}${phase}:${week}`
}

export function readChecklist(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function parseChecklist(raw: string | null): Set<string> {
  if (!raw) return new Set()
  try {
    const parsed: unknown = JSON.parse(raw)
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

export function writeChecklist(key: string, ids: Set<string>): boolean {
  try {
    if (ids.size) window.localStorage.setItem(key, JSON.stringify([...ids]))
    else window.localStorage.removeItem(key)
    window.dispatchEvent(new Event(EVENT))
    return true
  } catch {
    return false
  }
}

export function subscribeChecklist(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

/** Стереть все отметки чек-листов (выход из аккаунта на общем телефоне). */
export function clearAllChecklists(): void {
  try {
    const keys: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)
      if (k?.startsWith(WEEK_CHECKLIST_PREFIX)) keys.push(k)
    }
    keys.forEach((k) => window.localStorage.removeItem(k))
  } catch {
    // хранилище недоступно — стирать нечего
  }
}
