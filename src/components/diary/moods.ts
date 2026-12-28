import type { DiaryEntry } from '@/payload-types'

/** Подписи настроения — без серверных зависимостей, чтобы форма дневника могла их импортировать. */
export type MoodValue = NonNullable<DiaryEntry['mood']>

/**
 * Настроение словами, без эмодзи. Значения — из коллекции, подписи — по screens.md 3.12
 * там, где смысл совпадает. «Устала» в коллекции нет — см. отчёт этапа.
 */
export const MOODS: { value: MoodValue; label: string }[] = [
  { value: 'good', label: 'Спокойно' },
  { value: 'great', label: 'Радостно' },
  { value: 'ok', label: 'Нормально' },
  { value: 'anxious', label: 'Тревожно' },
  { value: 'bad', label: 'Сложно' },
]

export function isMood(value: unknown): value is MoodValue {
  return typeof value === 'string' && MOODS.some((m) => m.value === value)
}

export function moodLabel(value: MoodValue | null | undefined): string | undefined {
  return value ? MOODS.find((m) => m.value === value)?.label : undefined
}

