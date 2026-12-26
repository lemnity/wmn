'use server'

import { isDistrict } from '@/data/labels'
import { listMatchCandidates } from '@/data/maternities'
import type { MaternityView, WashingView } from '@/data/types'
import { toLocalDay } from '@/data/dates'
import { matchMaternities, type MatchAnswers } from '@/lib/match'
import { findWashingConflicts } from '@/lib/washing'

import type { PodborAnswers, PodborItem, PodborResult } from '@/components/podbor/types'

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/

/** Ответы приходят с клиента — проверяем каждое поле, лишнее отбрасываем. */
function toMatchAnswers(raw: PodborAnswers): MatchAnswers {
  const answers: MatchAnswers = {}
  if (isDistrict(raw.district)) answers.district = raw.district
  if (raw.partnerBirth === 'yes') answers.partnerBirth = true
  if (raw.rooming === 'yes') answers.rooming = true
  if (raw.referral === 'yes') answers.hasReferral = true
  if (raw.referral === 'no') answers.hasReferral = false
  const m = typeof raw.dueMonth === 'string' ? raw.dueMonth.match(MONTH_RE) : null
  if (m) {
    // Месяц без дня: берём середину, окно санитарных дней ±14 дней почти покрывает месяц целиком
    answers.dueDate = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 15))
  }
  return answers
}

function capitalize(s: string): string {
  return s ? s[0].toLocaleUpperCase('ru') + s.slice(1) : s
}

/**
 * Подбор роддома (screens.md 3.5): считаем на сервере через matchMaternities из src/lib/match.ts,
 * отдаём 2–3 роддома с причинами. Пустым результат не бывает: если фильтр «без направления»
 * никого не оставил, показываем лучшие по остальным пунктам и честно говорим, что точного совпадения нет.
 */
export async function findMaternities(raw: PodborAnswers): Promise<PodborResult> {
  const answers = toMatchAnswers(raw ?? {})
  const { maternities, periods, views } = await listMatchCandidates()

  let results = matchMaternities(answers, maternities, periods, 3)
  let relaxedReferral = false
  if (results.length === 0 && answers.hasReferral === false) {
    results = matchMaternities({ ...answers, hasReferral: undefined }, maternities, periods, 3)
    relaxedReferral = true
  }

  const items: PodborItem[] = results.flatMap((r) => {
    const view: MaternityView | undefined = views.get(r.id)
    if (!view) return []
    const missing: string[] = []
    if (answers.district && view.districtValue !== answers.district) missing.push('другой район')
    if (answers.partnerBirth && !view.serviceValues.includes('partner_birth'))
      missing.push('партнёрские роды не указаны')
    if (answers.rooming && !view.serviceValues.includes('joint_stay'))
      missing.push('совместное пребывание не указано')
    if (relaxedReferral && !view.serviceValues.includes('oms_no_referral'))
      missing.push('без направления не принимает')

    let washing: WashingView | undefined
    if (answers.dueDate) {
      const conflict = findWashingConflicts(answers.dueDate, periods, r.id)[0]
      if (conflict)
        washing = { startsAt: toLocalDay(conflict.startsAt), endsAt: toLocalDay(conflict.endsAt) }
    }

    return [
      {
        maternity: view,
        reasons: r.reasons.filter((x) => !x.startsWith('закрыт на санитарные дни')).map(capitalize),
        missing,
        washing,
      },
    ]
  })

  const exact = items.length > 0 && items[0].missing.length === 0 && !items[0].washing
  return { exact, items }
}
