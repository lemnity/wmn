import { describe, expect, it } from 'vitest'

import {
  EGG_MIN_SCALE,
  eggCaption,
  eggValueText,
  getEggProgress,
  tickPosition,
} from '@/lib/eggProgress'
import { getPostpartumProgress, getPregnancyProgress } from '@/lib/pregnancy'

const preg = (week: number, day = 1, isPastDue = false) =>
  getEggProgress({ phase: 'pregnancy', week, day, isPastDue })
const post = (week: number, day = 1, isOver = false) =>
  getEggProgress({ phase: 'postpartum', week, day, isOver })

const d = (s: string) => new Date(`${s}T00:00:00Z`)

describe('getEggProgress — беременность', () => {
  it('каждый день сдвигает бегунок', () => {
    const a = preg(25, 1)
    const b = preg(25, 2)
    expect(b.position).toBeGreaterThan(a.position)
    expect(b.position - a.position).toBeCloseTo(1 / 280, 10)
  })

  it('позиция считается по дням: 25+3 → (24·7+2)/280', () => {
    expect(preg(25, 3).position).toBeCloseTo((24 * 7 + 2) / 280, 10)
    expect(preg(25, 3).elapsedDays).toBe(170)
  })

  it('одна дата ПДР → одна истина: позиция растёт ровно на день за календарный день', () => {
    const due = d('2027-04-10')
    const p1 = getPregnancyProgress(due, d('2026-12-26'))
    const p2 = getPregnancyProgress(due, d('2026-12-27'))
    const e1 = getEggProgress({ phase: 'pregnancy', ...p1 })
    const e2 = getEggProgress({ phase: 'pregnancy', ...p2 })
    expect(e2.elapsedDays - e1.elapsedDays).toBe(1)
    expect(e1.position).toBeCloseTo((280 - p1.daysLeft) / 280, 10)
  })

  it('начало шкалы: 1+0 → 0, целое и самое маленькое', () => {
    expect(preg(1, 1)).toMatchObject({ position: 0, stage: 'whole', scale: EGG_MIN_SCALE })
  })

  it('яйцо в стадии whole растёт с неделями', () => {
    expect(preg(20).scale).toBeGreaterThan(preg(8).scale)
    expect(preg(35, 7).scale).toBeLessThanOrEqual(1)
    expect(preg(36, 1).scale).toBe(1)
  })

  it('граница 35+6 / 36+0: whole → hairline', () => {
    expect(preg(35, 7).stage).toBe('whole')
    expect(preg(36, 1).stage).toBe('hairline')
  })

  it('граница 37+6 / 38+0: hairline → cracked', () => {
    expect(preg(37, 7).stage).toBe('hairline')
    expect(preg(38, 1).stage).toBe('cracked')
  })

  it('граница 39+6 / 40+0: cracked → hatching', () => {
    expect(preg(39, 7).stage).toBe('cracked')
    expect(preg(40, 1).stage).toBe('hatching')
    expect(preg(40, 1).position).toBeCloseTo(273 / 280, 10)
  })

  it('после ПДР — hatching и бегунок в конце шкалы', () => {
    expect(preg(40, 2, true)).toMatchObject({ stage: 'hatching', position: 1 })
    expect(preg(41, 3, true)).toMatchObject({ stage: 'hatching', position: 1 })
  })

  it('клампы: до начала и после 42 недель', () => {
    expect(preg(0, 1).position).toBe(0)
    expect(preg(-3, 9).elapsedDays).toBe(6)
    expect(preg(50, 7)).toMatchObject({ position: 1, stage: 'hatching', elapsedDays: 42 * 7 - 1 })
    expect(preg(25, 0).elapsedDays).toBe(preg(25, 1).elapsedDays)
  })

  it('без дня — первый день недели', () => {
    expect(getEggProgress({ phase: 'pregnancy', week: 30 }).elapsedDays).toBe(29 * 7)
  })

  it('getPregnancyProgress до начала срока → 0', () => {
    const p = getPregnancyProgress(d('2028-01-01'), d('2026-12-26'))
    expect(getEggProgress({ phase: 'pregnancy', ...p }).position).toBe(0)
  })
})

describe('getEggProgress — после родов', () => {
  it('всегда птенчик, позиция по дням своей шкалы', () => {
    expect(post(1, 1)).toMatchObject({ stage: 'chick', position: 0, growth: 0 })
    expect(post(2, 1).position).toBeCloseTo(7 / 280, 10)
    expect(post(2, 2).position).toBeGreaterThan(post(2, 1).position)
  })

  it('птенчик подрастает ступенями', () => {
    expect(post(13, 7).growth).toBe(0)
    expect(post(14, 1).growth).toBe(1)
    expect(post(27, 7).growth).toBe(1)
    expect(post(28, 1).growth).toBe(2)
  })

  it('isOver → конец шкалы', () => {
    const birth = d('2027-05-01')
    const pp = getPostpartumProgress(birth, d('2028-06-01'))
    expect(pp.isOver).toBe(true)
    expect(getEggProgress({ phase: 'postpartum', ...pp })).toMatchObject({ position: 1, growth: 2 })
    expect(post(40, 7).position).toBeLessThan(1)
  })

  it('неделя выше 40 клампится', () => {
    expect(post(45, 7).elapsedDays).toBe(279)
  })
})

describe('подписи', () => {
  it('подпись только на поздних стадиях', () => {
    expect(eggCaption('whole')).toBeNull()
    expect(eggCaption('chick')).toBeNull()
    expect(eggCaption('hairline')).toBeTruthy()
    expect(eggCaption('cracked')).toBeTruthy()
    expect(eggCaption('hatching')).toBeTruthy()
  })

  it('текст для диктора по-русски', () => {
    expect(eggValueText({ phase: 'pregnancy', week: 25, day: 3 }, 'whole')).toBe(
      '25 неделя, 3 день',
    )
    expect(eggValueText({ phase: 'postpartum', week: 12 }, 'chick')).toBe('12 неделя после родов')
    expect(eggValueText({ phase: 'pregnancy', week: 38, day: 1 }, 'cracked')).toBe(
      '38 неделя, 1 день. Скоро встреча',
    )
  })

  it('отметки на шкале — полные недели: 13, 27, ПДР в конце', () => {
    expect(tickPosition(0)).toBe(0)
    expect(tickPosition(13)).toBeCloseTo(91 / 280, 10)
    expect(tickPosition(40)).toBe(1)
    expect(tickPosition(42)).toBe(1)
  })
})
