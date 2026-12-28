import type { PathMilestone } from '@/components/ui/Path'
import { daysBetween } from '@/data/dates'
import { layoutPathMarks } from '@/lib/homeCharts'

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

type RawMilestone = { at: number; label: string; spoken: string; priority: number }

/** Вехи для диктора: все, даже те, чьи подписи не поместились на рисунке. */
export type SpokenMark = { at: number; text: string }

/**
 * Раскладка подписей — общая с главной (layoutPathMarks): важные вехи (ПДР, санитарные дни, экскурсия)
 * всегда, отметки недель — если не мешают; близкие уходят над линию, но не туда, где стоит яичко.
 * Своя жадная раскладка без учёта яичка на 360px давала наезд яичка на «санитарные дни».
 */
function layout(raw: RawMilestone[], progress: number) {
  return {
    milestones: layoutPathMarks(raw, progress) as PathMilestone[],
    spoken: [...raw].sort((a, b) => a.at - b.at).map((m) => ({ at: m.at, text: m.spoken })),
  }
}

export function pregnancyMilestones(
  dueDay: string | null,
  events: WeekPathEvent[],
  progress: number,
): {
  milestones: PathMilestone[]
  spoken: SpokenMark[]
} {
  const raw: RawMilestone[] = [
    { at: (13 * 7) / TOTAL_DAYS, label: '13 нед', spoken: 'конец первого триместра', priority: 0 },
    { at: (27 * 7) / TOTAL_DAYS, label: '27 нед', spoken: 'конец второго триместра', priority: 0 },
  ]
  if (dueDay) {
    for (const e of events) {
      const at = shareForDay(e.day, dueDay)
      raw.push(
        e.kind === 'washing'
          ? {
              at,
              label: 'санитарные дни',
              spoken: `санитарные дни в роддоме с ${dayShortLabel(e.day)}`,
              priority: 2,
            }
          : { at, label: 'экскурсия', spoken: `экскурсия ${dayShortLabel(e.day)}`, priority: 1 },
      )
    }
  }
  raw.push({
    at: 1,
    label: dueDay ? `ПДР ${dayShortLabel(dueDay)}` : 'ПДР',
    spoken: dueDay ? `ПДР ${dayShortLabel(dueDay)}` : 'ПДР',
    priority: 3,
  })
  return layout(raw, progress)
}

export function postpartumMilestones(progress: number): {
  milestones: PathMilestone[]
  spoken: SpokenMark[]
} {
  const raw: RawMilestone[] = [10, 20, 30, 40].map((w) => ({
    at: w / 40,
    label: w === 40 ? '40 нед' : String(w),
    spoken: `${w} неделя`,
    priority: w === 40 ? 1 : 0,
  }))
  return layout(raw, progress)
}
