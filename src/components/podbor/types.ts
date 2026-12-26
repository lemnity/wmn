import type { MaternityView, WashingView } from '@/data/types'

/** Ответы шагов подбора. Все необязательны: любой вопрос можно пропустить. */
export type PodborAnswers = {
  district?: string
  partnerBirth?: 'yes' | 'no' | 'unknown'
  rooming?: 'yes' | 'no' | 'any'
  referral?: 'yes' | 'no' | 'unknown'
  /** `YYYY-MM` */
  dueMonth?: string
}

export type PodborItem = {
  maternity: MaternityView
  reasons: string[]
  /** Чего из просьб нет у роддома — говорим честно. */
  missing: string[]
  /** Санитарные дни, пересекающие окно ±14 дней от даты родов. */
  washing?: WashingView
}

export type PodborResult = { exact: boolean; items: PodborItem[] }
