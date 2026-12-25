/**
 * Типы данных для UI — то, что серверный слой src/data отдаёт страницам.
 * Payload-документы наружу не уходят: только нужные поля, даты — в местном времени Челябинска.
 *
 * Даты-дни — строки `YYYY-MM-DD`, даты со временем — ISO c поясом `+05:00`
 * (Asia/Yekaterinburg, без перехода на летнее время). Так их понимают форматтеры
 * из src/components/mock.ts, которые читают строку как есть.
 */

import type { Maternity as MockMaternity } from '@/components/mock'

export type DistrictValue =
  | 'kalininsky'
  | 'kurchatovsky'
  | 'leninsky'
  | 'metallurgichesky'
  | 'sovetsky'
  | 'traktorozavodsky'
  | 'centralny'
  | 'region'

export type ServiceValue =
  | 'partner_birth'
  | 'joint_stay'
  | 'family_room'
  | 'paid_contract'
  | 'oms_no_referral'
  | 'epidural'
  | 'vertical_birth'
  | 'nicu'
  | 'perinatal_center'

export type Phase = 'pregnancy' | 'postpartum'

export type WashingView = { startsAt: string; endsAt: string; note?: string }

export type ExcursionView = {
  id: string
  /** ISO c +05:00. */
  startsAt: string
  capacity: number
  /** Свободные места, если удалось посчитать. */
  seatsLeft?: number
  note?: string
}

export type StaffView = {
  name: string
  position?: string
  photo?: { url: string; alt: string; width?: number; height?: number }
}

export type VideoView = {
  /** Исходная ссылка (Kinescope / VK Video). */
  url: string
  /** Адрес для iframe, если ссылку удалось распознать. */
  embedUrl?: string
  provider: 'kinescope' | 'vk' | 'other'
}

/**
 * Роддом для списков и карточки. Совместим с моковым типом из src/components/mock.ts,
 * поэтому подходит готовым экранам-образцам.
 */
export type MaternityView = MockMaternity & {
  districtValue: DistrictValue
  serviceValues: ServiceValue[]
  /** Телефон для «Срочно»: отмеченный «Для кнопки „Срочно“» или первый. */
  emergencyPhone?: string
  /** Мойка, которая идёт сегодня. */
  washingNow?: WashingView
  /** Ближайшая будущая мойка (в пределах 60 дней) или текущая. */
  washingSoon?: WashingView
  /** Данные старше 30 дней. */
  isStale: boolean
}

export type MaternityDetailView = MaternityView & {
  video?: VideoView
  staff: StaffView[]
  excursions: ExcursionView[]
  /** Все мойки от сегодняшнего дня вперёд. */
  upcomingWashing: WashingView[]
}

export type MaternityFilters = {
  q?: string
  district?: DistrictValue
  services?: ServiceValue[]
  /** Только те, что не на мойке сегодня. */
  acceptingNow?: boolean
  hasVideo?: boolean
}

export type RedFlagView = {
  id: string
  phase: Phase
  title: string
  body: string
  urgency: 'call_emergency' | 'go_maternity' | 'doctor_soon'
  reviewedBy?: string
  /** `YYYY-MM-DD` */
  reviewedAt?: string
}

export type SupportTopicValue =
  'crisis' | 'breastfeeding' | 'psychology' | 'sleep' | 'legal' | 'other'
export type SupportKindValue = 'nko' | 'psychological' | 'hotline' | 'state' | 'legal' | 'community'

export type SupportContactView = {
  id: string
  name: string
  kind: SupportKindValue
  topics: SupportTopicValue[]
  description?: string
  phone?: string
  url?: string
  hours?: string
}

export type BagCategoryValue = 'documents' | 'mom_delivery' | 'mom_ward' | 'baby' | 'discharge'

export type BagItemView = {
  id: string
  title: string
  category: BagCategoryValue
  note?: string
}
