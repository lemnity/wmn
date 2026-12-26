import type { PathMilestone } from '@/components/ui/Path'
import { daysBetween } from '@/data/dates'

/**
 * Вехи «Тропинки» в «Моей неделе» (art-direction-v4.md, «Главный элемент»). Чистые функции:
 * положение на пути — доля 280 дней (как у «Яичка»), подписи — коротко, без оценок.
 */

const TOTAL_DAYS = 280
const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
]

/** «17 апр» */
export function dayShortLabel(day: string): string {
  const [, m, d] = day.slice(0, 10).split('-').map(Number)
  return `${d} ${MONTHS_SHORT[m - 1]}`
}

/** Доля пути для календарного дня при известной ПДР: ПДР — конец пути. */
export function shareForDay(day: string, dueDay: string): number {
  const share = (TOTAL_DAYS - daysBetween(day.slice(0, 10), dueDay.slice(0, 10))) / TOTAL_DAYS
  return Math.min(Math.max(share, 0), 1)
}

export type WeekPathEvent = { kind: 'washing' | 'excursion'; day: string }

type RawMilestone = { at: number; label: string; spoken: string }

/**
 * Близкие подписи разносим над и под линией: подпись занимает около 18% ширины пути на телефоне.
 * Жадно: по возрастанию положения, «под линией», если там свободно, иначе «над».
 */
export function placeMilestones(items: RawMilestone[], gap = 0.18): PathMilestone[] {
  const sorted = [...items].sort((a, b) => a.at - b.at)
  let lastBelow = -Infinity
  let lastAbove = -Infinity
  return sorted.map((m) => {
    let placement: 'above' | 'below' = 'below'
    if (m.at - lastBelow < gap && m.at - lastAbove >= gap) placement = 'above'
    if (placement === 'below') lastBelow = m.at
    else lastAbove = m.at
    return { at: m.at, label: m.label, placement }
  })
}

export function pregnancyMilestones(
  dueDay: string | null,
  events: WeekPathEvent[],
): {
  milestones: PathMilestone[]
  spoken: string[]
} {
  const raw: RawMilestone[] = [
    { at: (13 * 7) / TOTAL_DAYS, label: '13 нед', spoken: 'конец первого триместра' },
    { at: (27 * 7) / TOTAL_DAYS, label: '27 нед', spoken: 'конец второго триместра' },
  ]
  if (dueDay) {
    for (const e of events) {
      const at = shareForDay(e.day, dueDay)
      raw.push(
        e.kind === 'washing'
          ? { at, label: 'Санитарные дни', spoken: `санитарные дни в роддоме с ${dayShortLabel(e.day)}` }
          : { at, label: 'Экскурсия', spoken: `экскурсия ${dayShortLabel(e.day)}` },
      )
    }
  }
  raw.push({
    at: 1,
    label: dueDay ? `ПДР ${dayShortLabel(dueDay)}` : 'ПДР',
    spoken: dueDay ? `ПДР ${dayShortLabel(dueDay)}` : 'ПДР',
  })
  return {
    milestones: placeMilestones(raw),
    spoken: [...raw].sort((a, b) => a.at - b.at).map((m) => m.spoken),
  }
}

export function postpartumMilestones(): { milestones: PathMilestone[]; spoken: string[] } {
  const raw: RawMilestone[] = [10, 20, 30, 40].map((w) => ({
    at: w / 40,
    label: w === 40 ? '40 нед' : String(w),
    spoken: `${w} неделя`,
  }))
  return { milestones: placeMilestones(raw), spoken: raw.map((m) => m.spoken) }
}
