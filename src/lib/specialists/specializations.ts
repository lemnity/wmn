/**
 * Направления каталога помогающих специалистов (PRD 5.3.2).
 * Медицинский массаж и психотерапия в каталог не входят: для них нужна медицинская лицензия
 * (rules.md 1.5, memory.md 26.12.2026). Модуль без зависимостей — годится и для клиента.
 */
export const SPECIALIZATIONS = [
  { value: 'doula', label: 'Доула', plural: 'Доулы', emoji: '🤱' },
  { value: 'breastfeeding', label: 'Консультант по грудному вскармливанию', plural: 'Консультанты по ГВ', emoji: '🍼' },
  { value: 'psychologist', label: 'Психолог', plural: 'Психологи', emoji: '🌿' },
  { value: 'nanny', label: 'Няня', plural: 'Няни', emoji: '🧸' },
  { value: 'sleep', label: 'Консультант по детскому сну', plural: 'Сон', emoji: '🌙' },
  { value: 'massage', label: 'Немедицинский массаж', plural: 'Массаж', emoji: '💆' },
] as const

export type SpecializationValue = (typeof SPECIALIZATIONS)[number]['value']

export function isSpecialization(value: unknown): value is SpecializationValue {
  return typeof value === 'string' && SPECIALIZATIONS.some((s) => s.value === value)
}

export function specializationLabel(value: string): string {
  return SPECIALIZATIONS.find((s) => s.value === value)?.label ?? value
}

export function specializationEmoji(value: string | null | undefined): string {
  return SPECIALIZATIONS.find((s) => s.value === value)?.emoji ?? '🤍'
}

/** Направление для эмодзи строки: выбранное в фильтре (если оно у специалиста есть), иначе первое. */
export function primarySpecialization(
  values: readonly string[],
  preferred?: string,
): SpecializationValue | null {
  if (preferred && values.includes(preferred) && isSpecialization(preferred)) return preferred
  const first = values.find(isSpecialization)
  return first ?? null
}

/** Форматы работы: выезд на дом, онлайн, приём в кабинете. */
export const FORMATS = [
  { value: 'visit', label: 'Выезд на дом', short: 'выезд' },
  { value: 'online', label: 'Онлайн', short: 'онлайн' },
  { value: 'office', label: 'Приём в кабинете', short: 'приём' },
] as const

export type FormatValue = (typeof FORMATS)[number]['value']

export function isFormat(value: unknown): value is FormatValue {
  return typeof value === 'string' && FORMATS.some((f) => f.value === value)
}

export function formatLabel(value: string): string {
  return FORMATS.find((f) => f.value === value)?.label ?? value
}
