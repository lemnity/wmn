/**
 * Подписи справочников для интерфейса. Модуль без серверных зависимостей:
 * его можно импортировать и в клиентские компоненты.
 */

import type {
  BagCategoryValue,
  DistrictValue,
  ServiceValue,
  SupportKindValue,
  SupportTopicValue,
} from './types'

export const DISTRICTS: { value: DistrictValue; label: string; short: string }[] = [
  { value: 'kalininsky', label: 'Калининский район', short: 'Калининский' },
  { value: 'kurchatovsky', label: 'Курчатовский район', short: 'Курчатовский' },
  { value: 'leninsky', label: 'Ленинский район', short: 'Ленинский' },
  { value: 'metallurgichesky', label: 'Металлургический район', short: 'Металлургический' },
  { value: 'sovetsky', label: 'Советский район', short: 'Советский' },
  { value: 'traktorozavodsky', label: 'Тракторозаводский район', short: 'Тракторозаводский' },
  { value: 'centralny', label: 'Центральный район', short: 'Центральный' },
  { value: 'region', label: 'Челябинская область', short: 'Область' },
]

export function districtLabel(value: string): string {
  return DISTRICTS.find((d) => d.value === value)?.label ?? value
}

export function isDistrict(value: unknown): value is DistrictValue {
  return typeof value === 'string' && DISTRICTS.some((d) => d.value === value)
}

export const SERVICES: { value: ServiceValue; label: string }[] = [
  { value: 'partner_birth', label: 'Партнёрские роды' },
  { value: 'joint_stay', label: 'Совместное пребывание' },
  { value: 'family_room', label: 'Семейная палата' },
  { value: 'paid_contract', label: 'Платные роды по контракту' },
  { value: 'oms_no_referral', label: 'Роды по ОМС без направления' },
  { value: 'epidural', label: 'Эпидуральная анестезия' },
  { value: 'vertical_birth', label: 'Вертикальные роды' },
  { value: 'nicu', label: 'Реанимация новорождённых' },
  { value: 'perinatal_center', label: 'Перинатальный центр' },
]

export function serviceLabel(value: string): string {
  return SERVICES.find((s) => s.value === value)?.label ?? value
}

export function isService(value: unknown): value is ServiceValue {
  return typeof value === 'string' && SERVICES.some((s) => s.value === value)
}

export const SUPPORT_TOPICS: { value: SupportTopicValue; label: string }[] = [
  { value: 'crisis', label: 'Если очень плохо' },
  { value: 'psychology', label: 'Психолог' },
  { value: 'breastfeeding', label: 'Грудное вскармливание' },
  { value: 'sleep', label: 'Сон' },
  { value: 'legal', label: 'Право и выплаты' },
  { value: 'other', label: 'Другое' },
]

export function isSupportTopic(value: unknown): value is SupportTopicValue {
  return typeof value === 'string' && SUPPORT_TOPICS.some((t) => t.value === value)
}

export const SUPPORT_KIND_LABELS: Record<SupportKindValue, string> = {
  nko: 'НКО',
  psychological: 'Психолог',
  hotline: 'Горячая линия',
  state: 'Госструктура',
  legal: 'Юристы',
  community: 'Сообщество',
}

/** Разделы сумки в порядке сборов. */
export const BAG_CATEGORIES: { value: BagCategoryValue; label: string }[] = [
  { value: 'documents', label: 'Документы' },
  { value: 'mom_delivery', label: 'Для вас — в родзал' },
  { value: 'mom_ward', label: 'Для вас — в палату' },
  { value: 'baby', label: 'Для ребёнка' },
  { value: 'discharge', label: 'На выписку' },
]

export function plural(n: number, forms: [string, string, string]): string {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return forms[0]
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1]
  return forms[2]
}
