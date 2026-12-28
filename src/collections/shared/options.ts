import type { Field, SelectField } from 'payload'

/** Группы коллекций в навигации админки. */
export const GROUPS = {
  maternities: 'Роддома',
  content: 'Контент',
  users: 'Пользователи',
  community: 'Сообщество',
  payments: 'Платежи',
  service: 'Служебное',
} as const

/** Районы Челябинска и «область» — общий справочник для роддомов и объявлений. */
export const DISTRICT_OPTIONS = [
  { label: 'Калининский', value: 'kalininsky' },
  { label: 'Курчатовский', value: 'kurchatovsky' },
  { label: 'Ленинский', value: 'leninsky' },
  { label: 'Металлургический', value: 'metallurgichesky' },
  { label: 'Советский', value: 'sovetsky' },
  { label: 'Тракторозаводский', value: 'traktorozavodsky' },
  { label: 'Центральный', value: 'centralny' },
  { label: 'Челябинская область (другой город)', value: 'region' },
]

export const PHASE_OPTIONS = [
  { label: 'Беременность', value: 'pregnancy' },
  { label: 'После родов', value: 'postpartum' },
]

/** Максимальная неделя для этапа: беременность 1–42, после родов 1–40. */
export const MAX_WEEK = { pregnancy: 42, postpartum: 40 } as const

export const phaseField = (overrides: Partial<SelectField> = {}): Field =>
  ({
    name: 'phase',
    type: 'select',
    label: 'Этап',
    required: true,
    defaultValue: 'pregnancy',
    index: true,
    options: PHASE_OPTIONS,
    ...overrides,
  }) as Field

export const validateWeekForPhase = (
  value: unknown,
  { siblingData }: { siblingData: Record<string, unknown> },
): true | string => {
  if (value === null || value === undefined || value === '') return true
  const week = Number(value)
  const phase = siblingData?.phase === 'postpartum' ? 'postpartum' : 'pregnancy'
  const max = MAX_WEEK[phase]
  if (!Number.isInteger(week) || week < 1 || week > max) {
    return phase === 'postpartum'
      ? `Для этапа «После родов» неделя от 1 до ${max}`
      : `Для этапа «Беременность» неделя от 1 до ${max}`
  }
  return true
}

/** Неделя 1–42 (беременность) или 1–40 (после родов) — проверяется по соседнему полю phase. */
export const weekField = (overrides: Partial<{ required: boolean }> = {}): Field => ({
  name: 'week',
  type: 'number',
  label: 'Неделя',
  min: 1,
  max: 42,
  required: overrides.required ?? true,
  index: true,
  validate: validateWeekForPhase,
  admin: { step: 1 },
})

export const dayField: Field = {
  name: 'day',
  type: 'number',
  label: 'День недели (1–7)',
  min: 1,
  max: 7,
  required: true,
  admin: { step: 1 },
}

/** Кто из врачей проверил текст и когда. */
export const reviewFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'reviewedBy', type: 'text', label: 'Проверил (врач)' },
      { name: 'reviewedAt', type: 'date', label: 'Дата проверки', admin: { date: { pickerAppearance: 'dayOnly' } } },
    ],
  },
]

export const orderField: Field = {
  name: 'order',
  type: 'number',
  label: 'Порядок',
  defaultValue: 0,
  admin: { position: 'sidebar' },
}

export const isValidUrl = (value: unknown): true | string => {
  if (value === null || value === undefined || value === '') return true
  try {
    const url = new URL(String(value))
    return url.protocol === 'https:' || url.protocol === 'http:' ? true : 'Ссылка должна начинаться с https://'
  } catch {
    return 'Укажите корректную ссылку'
  }
}
