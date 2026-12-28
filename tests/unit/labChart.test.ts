import { describe, expect, it } from 'vitest'

import { formatDelta, nearestPointIndex, summarizeSeries } from '@/lib/lab/chart'
import type { LabValuePoint } from '@/lib/lab/indicators'

function pt(id: string, takenAt: string, value: number | null, valueText: string | null = null): LabValuePoint {
  return { id, indicator: 'hgb', takenAt, week: null, phase: null, value, valueText, unit: 'г/л', refLow: null, refHigh: null, refText: null }
}

describe('summarizeSeries', () => {
  it('считает период, наименьшее, наибольшее и разницу с прошлым числом', () => {
    const s = summarizeSeries([pt('a', '2026-10-01', 112), pt('b', '2026-11-12', 108), pt('c', '2026-12-26', 118)])
    expect(s).toMatchObject({ count: 3, numericCount: 3, firstDay: '2026-10-01', lastDay: '2026-12-26', min: 108, max: 118, delta: 10, previousDay: '2026-11-12' })
  })

  it('текстовые значения не участвуют в числах, разница — между числовыми', () => {
    const s = summarizeSeries([pt('a', '2026-10-01', 1.2), pt('b', '2026-11-01', null, 'не обнаружено'), pt('c', '2026-12-01', 0.8)])
    expect(s.count).toBe(3)
    expect(s.numericCount).toBe(2)
    expect(s.delta).toBe(-0.4)
    expect(s.previousDay).toBe('2026-10-01')
  })

  it('одно значение — разницы нет', () => {
    const s = summarizeSeries([pt('a', '2026-12-01', 5)])
    expect(s.delta).toBeNull()
    expect(s.previousDay).toBeNull()
  })
})

describe('formatDelta', () => {
  it('знак и запятая', () => {
    expect(formatDelta(6)).toBe('+6')
    expect(formatDelta(-0.4)).toBe('−0,4')
    expect(formatDelta(0)).toBe('0')
  })
})

describe('nearestPointIndex', () => {
  it('ближайшая по X', () => {
    const pts = [{ x: 10 }, { x: 100 }, { x: 200 }]
    expect(nearestPointIndex(pts, 0)).toBe(0)
    expect(nearestPointIndex(pts, 140)).toBe(1)
    expect(nearestPointIndex(pts, 160)).toBe(2)
    expect(nearestPointIndex([], 5)).toBe(-1)
  })
})
