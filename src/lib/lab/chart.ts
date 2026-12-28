import type { LabValuePoint } from './indicators'

/**
 * Геометрия лёгкого SVG-графика «Динамика»: точки по дате, полоса диапазона с бланка.
 * Без зависимостей; сам рисунок — в src/components/lab/LabChartInteractive.tsx.
 */

export type ChartBox = {
  width: number
  height: number
  padLeft: number
  padRight: number
  padTop: number
  padBottom: number
}

export const DEFAULT_BOX: ChartBox = {
  width: 340,
  height: 200,
  padLeft: 44,
  padRight: 16,
  padTop: 16,
  padBottom: 40,
}

export type ChartPoint = {
  id: string
  x: number
  y: number
  value: number
  takenAt: string
  week: number | null
}

export type ChartModel = {
  points: ChartPoint[]
  /** Полосы диапазона с бланка: прямоугольники по соседним точкам с одинаковым диапазоном. */
  bands: { x: number; y: number; width: number; height: number }[]
  yTicks: { y: number; label: number }[]
  min: number
  max: number
}

function dayNum(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) / 86_400_000
}

/** «Красивый» шаг шкалы: 1, 2, 5 × 10^n. */
export function niceStep(span: number, ticks = 4): number {
  if (!(span > 0)) return 1
  const raw = span / ticks
  const pow = 10 ** Math.floor(Math.log10(raw))
  const n = raw / pow
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow
}

export function buildChart(points: LabValuePoint[], box: ChartBox = DEFAULT_BOX): ChartModel {
  const numeric = points.filter(
    (p): p is LabValuePoint & { value: number } => typeof p.value === 'number',
  )
  if (numeric.length === 0) return { points: [], bands: [], yTicks: [], min: 0, max: 1 }

  const ys: number[] = []
  for (const p of numeric) {
    ys.push(p.value)
    if (p.refLow !== null) ys.push(p.refLow)
    if (p.refHigh !== null) ys.push(p.refHigh)
  }
  let lo = Math.min(...ys)
  let hi = Math.max(...ys)
  if (lo === hi) {
    const d = Math.abs(lo) * 0.1 || 1
    lo -= d
    hi += d
  }
  const step = niceStep(hi - lo)
  const min = Math.floor(lo / step) * step
  const max = Math.ceil(hi / step) * step

  const innerW = box.width - box.padLeft - box.padRight
  const innerH = box.height - box.padTop - box.padBottom
  const days = numeric.map((p) => dayNum(p.takenAt))
  const d0 = Math.min(...days)
  const d1 = Math.max(...days)
  const xOf = (day: number) =>
    d1 === d0 ? box.padLeft + innerW / 2 : box.padLeft + ((day - d0) / (d1 - d0)) * innerW
  const yOf = (v: number) => box.padTop + (1 - (v - min) / (max - min)) * innerH

  const chartPoints = numeric.map((p) => ({
    id: p.id,
    x: round(xOf(dayNum(p.takenAt))),
    y: round(yOf(p.value)),
    value: p.value,
    takenAt: p.takenAt,
    week: p.week,
  }))

  // Полоса: группируем соседние точки с одинаковым диапазоном; одиночная точка — полоса ±10 px.
  const bands: ChartModel['bands'] = []
  let i = 0
  while (i < numeric.length) {
    const p = numeric[i]!
    if (p.refLow === null && p.refHigh === null) {
      i++
      continue
    }
    let j = i
    while (
      j + 1 < numeric.length &&
      numeric[j + 1]!.refLow === p.refLow &&
      numeric[j + 1]!.refHigh === p.refHigh
    )
      j++
    const xa = chartPoints[i]!.x
    const xb = chartPoints[j]!.x
    const left = Math.max(box.padLeft, (i === j ? xa : xa) - 10)
    const right = Math.min(box.width - box.padRight, xb + 10)
    const top = yOf(p.refHigh ?? max)
    const bottom = yOf(p.refLow ?? min)
    bands.push({
      x: round(left),
      y: round(top),
      width: round(right - left),
      height: round(bottom - top),
    })
    i = j + 1
  }

  const yTicks: ChartModel['yTicks'] = []
  for (let v = min; v <= max + step / 2; v += step) {
    const label = Number(v.toFixed(6))
    yTicks.push({ y: round(yOf(label)), label })
  }

  return { points: chartPoints, bands, yTicks, min, max }
}

function round(n: number): number {
  return Math.round(n * 10) / 10
}

/** Ближайшая по X точка — для «ведения пальцем» по графику. */
export function nearestPointIndex(points: { x: number }[], x: number): number {
  let best = -1
  let bestDist = Infinity
  points.forEach((p, i) => {
    const d = Math.abs(p.x - x)
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  })
  return best
}

export type SeriesSummary = {
  count: number
  numericCount: number
  firstDay: string
  lastDay: string
  min: number | null
  max: number | null
  /** Разница последнего числового значения с предыдущим числовым. Без оценки «лучше/хуже». */
  delta: number | null
  previousDay: string | null
}

/** Сводка ряда для страницы показателя: сколько раз, за какой период, наименьшее и наибольшее. */
export function summarizeSeries(points: LabValuePoint[]): SeriesSummary {
  const numeric = points.filter((p): p is LabValuePoint & { value: number } => typeof p.value === 'number')
  const values = numeric.map((p) => p.value)
  const last = numeric[numeric.length - 1]
  const prev = numeric[numeric.length - 2]
  return {
    count: points.length,
    numericCount: numeric.length,
    firstDay: points[0]?.takenAt ?? '',
    lastDay: points[points.length - 1]?.takenAt ?? '',
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
    delta: last && prev ? Number((last.value - prev.value).toFixed(6)) : null,
    previousDay: prev?.takenAt ?? null,
  }
}

/** Разница со знаком: «+6», «−0,4», «0». Минус — типографский. */
export function formatDelta(delta: number): string {
  const abs = Math.abs(delta).toLocaleString('ru-RU', { maximumFractionDigits: 3, useGrouping: false })
  if (delta > 0) return `+${abs}`
  if (delta < 0) return `−${abs}`
  return '0'
}
