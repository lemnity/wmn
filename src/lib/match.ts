import { findWashingConflicts, type WashingPeriod } from './washing'

export type MatchAnswers = {
  district?: string
  partnerBirth?: boolean
  rooming?: boolean
  hasReferral?: boolean
  dueDate?: Date
}

export type MatchMaternity = {
  id: string
  name: string
  district: string
  services: string[]
  acceptsWithoutReferral: boolean
}

export type MatchResult = { id: string; score: number; reasons: string[] }

export const MATCH_WEIGHTS = {
  district: 3,
  partnerBirth: 2,
  rooming: 2,
  washing: -5,
} as const

export function matchMaternities(
  answers: MatchAnswers,
  maternities: MatchMaternity[],
  periods: WashingPeriod[],
  limit = 3,
): MatchResult[] {
  const scored: (MatchResult & { name: string })[] = []

  for (const m of maternities) {
    const withoutReferral = answers.hasReferral === false
    if (withoutReferral && !m.acceptsWithoutReferral) continue

    let score = 0
    const reasons: string[] = []

    if (answers.district && m.district === answers.district) {
      score += MATCH_WEIGHTS.district
      reasons.push('в вашем районе')
    }
    if (answers.partnerBirth && m.services.includes('partner_birth')) {
      score += MATCH_WEIGHTS.partnerBirth
      reasons.push('есть партнёрские роды')
    }
    if (answers.rooming && m.services.includes('rooming')) {
      score += MATCH_WEIGHTS.rooming
      reasons.push('есть совместное пребывание')
    }
    if (withoutReferral) {
      reasons.push('принимает без направления')
    }
    if (answers.dueDate && findWashingConflicts(answers.dueDate, periods, m.id).length > 0) {
      score += MATCH_WEIGHTS.washing
      reasons.push('закрыт на санитарные дни около вашей даты')
    }

    scored.push({ id: m.id, name: m.name, score, reasons })
  }

  // Сортировка не зависит от порядка входа: при равных баллах и имени решает id
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.name.localeCompare(b.name, 'ru') ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )

  return scored.slice(0, Math.max(0, limit)).map(({ id, score, reasons }) => ({ id, score, reasons }))
}
