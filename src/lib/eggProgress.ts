import { MAX_WEEK, POSTPARTUM_WEEKS, PREGNANCY_DAYS } from './pregnancy'

/**
 * «Яичко» — индикатор срока (art-direction.md, раздел «Яичко — индикатор срока»).
 * Чистая логика без React: позиция бегунка на шкале и стадия рисунка по неделе и дню,
 * которые уже посчитаны из одной даты (getPregnancyProgress / getPostpartumProgress).
 *
 * Стадии беременности (неделя+день):
 *   whole    — до 35+6: целое яйцо, слегка растёт с неделями;
 *   hairline — 36+0…37+6: первая тонкая трещинка;
 *   cracked  — 38+0…39+6: трещинки сеткой;
 *   hatching — 40+0 и позже (и всё, что после ПДР): кусочек скорлупы приподнят, яйцо покачивается.
 * После родов — chick: птенчик вылез и стоит рядом с пустой скорлупкой, подпрыгивает (motion-safe);
 * растёт ступенями (0 → 1 → 2) по своей шкале 40 недель.
 */
export type EggStage = 'whole' | 'hairline' | 'cracked' | 'hatching' | 'chick'

export type EggPhase = 'pregnancy' | 'postpartum'

export type EggInput = {
  phase: EggPhase
  /** Неделя этапа: беременность 1..42, после родов 1..40. */
  week: number
  /** День недели 1..7. Если не известен (листаем другую неделю) — считаем первым днём. */
  day?: number
  /** Беременность: сегодня позже ПДР. */
  isPastDue?: boolean
  /** После родов: прошло больше 40 недель. */
  isOver?: boolean
}

export type EggProgress = {
  stage: EggStage
  /** 0..1 — где стоит бегунок на шкале. */
  position: number
  /** Прошло дней от начала шкалы (0 — неделя 1, день 1), с клампом. */
  elapsedDays: number
  /** Длина шкалы в днях (280 и для беременности, и после родов). */
  totalDays: number
  /** Масштаб яйца: в стадии whole растёт с 0.7 до 1, дальше 1. */
  scale: number
  /** Ступень роста птенчика 0..2 (только chick), иначе 0. */
  growth: 0 | 1 | 2
}

export const EGG_TOTAL_DAYS = PREGNANCY_DAYS
export const POSTPARTUM_TOTAL_DAYS = POSTPARTUM_WEEKS * 7

/** Первые дни стадий (elapsed-дни от 1+0). */
export const EGG_STAGE_START = {
  hairline: (36 - 1) * 7, // 36+0
  cracked: (38 - 1) * 7, // 38+0
  hatching: (40 - 1) * 7, // 40+0
} as const

export const EGG_MIN_SCALE = 0.7

/** Отметки на дорожке (недели): триместры и рубеж 40 недель; после родов — каждые 10 недель. */
export const EGG_TICKS: Record<EggPhase, readonly number[]> = {
  pregnancy: [13, 27, 40],
  postpartum: [10, 20, 30, 40],
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

function toInt(n: number | undefined, fallback: number): number {
  return typeof n === 'number' && Number.isFinite(n) ? Math.floor(n) : fallback
}

/** Дни от 1+0 по неделе и дню; неделя и день приводятся к допустимым границам. */
export function elapsedFromWeekDay(week: number, day: number | undefined, maxWeek: number): number {
  const w = clamp(toInt(week, 1), 1, maxWeek)
  const d = clamp(toInt(day, 1), 1, 7)
  return (w - 1) * 7 + (d - 1)
}

/** Позиция на шкале (0..1) для отметки «N полных недель»: 13 — конец первого триместра, 40 — ПДР (конец шкалы). */
export function tickPosition(week: number, totalDays: number = EGG_TOTAL_DAYS): number {
  return clamp((week * 7) / totalDays, 0, 1)
}

function growthFor(elapsed: number): 0 | 1 | 2 {
  if (elapsed >= (28 - 1) * 7) return 2
  if (elapsed >= (14 - 1) * 7) return 1
  return 0
}

export function getEggProgress(input: EggInput): EggProgress {
  if (input.phase === 'postpartum') {
    const totalDays = POSTPARTUM_TOTAL_DAYS
    const elapsed = input.isOver
      ? totalDays
      : elapsedFromWeekDay(input.week, input.day, POSTPARTUM_WEEKS)
    return {
      stage: 'chick',
      position: clamp(elapsed / totalDays, 0, 1),
      elapsedDays: elapsed,
      totalDays,
      scale: 1,
      growth: growthFor(elapsed),
    }
  }

  const totalDays = EGG_TOTAL_DAYS
  const elapsed = elapsedFromWeekDay(input.week, input.day, MAX_WEEK)
  const position = input.isPastDue ? 1 : clamp(elapsed / totalDays, 0, 1)

  let stage: EggStage
  if (input.isPastDue || elapsed >= EGG_STAGE_START.hatching) stage = 'hatching'
  else if (elapsed >= EGG_STAGE_START.cracked) stage = 'cracked'
  else if (elapsed >= EGG_STAGE_START.hairline) stage = 'hairline'
  else stage = 'whole'

  const growthShare = clamp(elapsed / EGG_STAGE_START.hairline, 0, 1)
  const scale = stage === 'whole' ? EGG_MIN_SCALE + (1 - EGG_MIN_SCALE) * growthShare : 1

  return { stage, position, elapsedDays: elapsed, totalDays, scale, growth: 0 }
}

/**
 * Мягкая подпись — только на поздних стадиях. Без медицинских обещаний и оценок.
 * На этапе после родов подписи нет: там важна неделя, а не метафора.
 */
export function eggCaption(stage: EggStage): string | null {
  switch (stage) {
    case 'hairline':
      return 'Последние недели'
    case 'cracked':
      return 'Скоро встреча'
    case 'hatching':
      return 'Встреча совсем близко'
    default:
      return null
  }
}

/** Текст для диктора: «25 неделя, 3 день» / «12 неделя после родов, 3 день». */
export function eggValueText(
  input: Pick<EggInput, 'phase' | 'week' | 'day'>,
  stage: EggStage,
): string {
  const base =
    input.phase === 'postpartum' ? `${input.week} неделя после родов` : `${input.week} неделя`
  const day = input.day ? `, ${input.day} день` : ''
  const caption = eggCaption(stage)
  return `${base}${day}${caption ? `. ${caption}` : ''}`
}
