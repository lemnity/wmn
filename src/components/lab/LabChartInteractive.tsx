'use client'

import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

import { buildChart, formatDelta, nearestPointIndex, type ChartBox } from '@/lib/lab/chart'
import {
  formatNumber,
  formatRange,
  formatValue,
  isOutsideBlankRange,
  type LabSeries,
  type LabValuePoint,
} from '@/lib/lab/indicators'

import { cn } from '../ui/cn'
import { dayShort, weekLabel } from './format'
import { OUTSIDE_NOTE } from './labText'

const BOX: ChartBox = {
  width: 340,
  height: 210,
  padLeft: 40,
  padRight: 14,
  padTop: 18,
  padBottom: 34,
}

/**
 * Интерактивная «Динамика»: чипы показателей, график с полосой диапазона с бланка,
 * выбор точки касанием, ведением пальца или стрелками — и карточка выбранного значения.
 * Все точки одного цвета, без «хорошо/плохо» (rules.md 1.5); красного нет.
 */
export function LabChartInteractive({
  series,
  quiet,
  linkToDetails = false,
}: {
  series: LabSeries[]
  quiet: boolean
  /** Ссылка из карточки значения на страницу показателя. */
  linkToDetails?: boolean
}) {
  const [activeId, setActiveId] = useState(series[0]?.id ?? '')
  const active = series.find((s) => s.id === activeId) ?? series[0]
  if (!active) return null

  return (
    <div className="flex flex-col gap-3">
      {series.length > 1 ? (
        <div
          role="group"
          aria-label="Показатель на графике"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]"
        >
          {series.map((s) => {
            const on = s.id === active.id
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => setActiveId(s.id)}
                className={cn(
                  'inline-flex min-h-tap shrink-0 items-center rounded-pill px-4 text-body-sm font-medium whitespace-nowrap transition-colors duration-200 ease-calm',
                  on ? 'bg-accent text-on-accent' : 'bg-surface text-ink hover:bg-surface-sunken',
                )}
              >
                {s.label}
              </button>
            )
          })}
        </div>
      ) : null}
      {/* key: при смене показателя выбор точки сбрасывается на последнее значение */}
      <SeriesChart key={active.id} series={active} quiet={quiet} linkToDetails={linkToDetails} />
    </div>
  )
}

function SeriesChart({
  series,
  quiet,
  linkToDetails,
}: {
  series: LabSeries
  quiet: boolean
  linkToDetails: boolean
}) {
  const model = useMemo(() => buildChart(series.points, BOX), [series.points])
  const byId = useMemo(() => new Map(series.points.map((p) => [p.id, p])), [series.points])
  const pts = model.points
  const [sel, setSel] = useState(pts.length - 1)
  const svgRef = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)
  const gradId = `lab-grad-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  if (pts.length === 0) {
    return (
      <p className="rounded-md bg-surface p-4 text-body-sm text-ink-muted">
        Значения записаны текстом — график строится только по числам. Все значения — на странице
        показателя.
      </p>
    )
  }

  const idx = Math.min(Math.max(sel, 0), pts.length - 1)
  const current = pts[idx]!
  const point = byId.get(current.id)!
  const prevChart = idx > 0 ? pts[idx - 1] : undefined
  const prev = prevChart ? byId.get(prevChart.id) : undefined

  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ')
  const baseY = BOX.height - BOX.padBottom
  const area =
    pts.length > 1 ? `${line} L${pts[pts.length - 1]!.x} ${baseY} L${pts[0]!.x} ${baseY} Z` : ''
  const labelEvery = Math.max(1, Math.ceil(pts.length / 4))

  function pick(clientX: number) {
    const svg = svgRef.current
    if (!svg) return
    const r = svg.getBoundingClientRect()
    const i = nearestPointIndex(pts, ((clientX - r.left) / r.width) * BOX.width)
    if (i >= 0) setSel(i)
  }
  function onPointerDown(e: PointerEvent<SVGSVGElement>) {
    dragging.current = true
    pick(e.clientX)
  }
  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    // мышь — по наведению; палец — пока ведёт по графику
    if (e.pointerType === 'mouse' || dragging.current) pick(e.clientX)
  }
  function onPointerUp() {
    dragging.current = false
  }
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const next =
      e.key === 'ArrowLeft'
        ? idx - 1
        : e.key === 'ArrowRight'
          ? idx + 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? pts.length - 1
              : null
    if (next === null) return
    e.preventDefault()
    setSel(Math.min(Math.max(next, 0), pts.length - 1))
  }

  // Подсказка над точкой; у краёв прижимаем, чтобы не вылезала за карточку.
  const leftPct = (current.x / BOX.width) * 100
  const topPct = (current.y / BOX.height) * 100
  const align =
    leftPct < 22 ? '-translate-x-[12%]' : leftPct > 78 ? '-translate-x-[88%]' : '-translate-x-1/2'
  const unit = series.unit ? ` ${series.unit}` : ''

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-md bg-surface p-3">
        <div
          role="group"
          tabIndex={0}
          aria-label={`График: ${series.label}. Значений: ${pts.length}. Стрелки влево и вправо выбирают значение.`}
          onKeyDown={onKeyDown}
          className="relative rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${BOX.width} ${BOX.height}`}
            className="h-auto w-full cursor-crosshair touch-pan-y select-none"
            aria-hidden="true"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={onPointerUp}
          >
            <defs>
              <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0} />
              </linearGradient>
            </defs>
            {model.yTicks.map((t) => (
              <g key={t.y}>
                <line
                  x1={BOX.padLeft}
                  x2={BOX.width - BOX.padRight}
                  y1={t.y}
                  y2={t.y}
                  className="stroke-line"
                  strokeWidth={1}
                />
                <text
                  x={BOX.padLeft - 6}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-ink-muted text-[11px] tabular-nums"
                >
                  {formatNumber(t.label)}
                </text>
              </g>
            ))}
            {model.bands.map((b, i) => (
              <rect
                key={i}
                x={b.x}
                y={b.y}
                width={Math.max(b.width, 1)}
                height={Math.max(b.height, 1)}
                rx={4}
                className="fill-secondary-soft"
              />
            ))}
            {area ? <path d={area} fill={`url(#${gradId})`} /> : null}
            {pts.length > 1 ? (
              <path
                d={line}
                fill="none"
                className="stroke-accent"
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}
            <line
              x1={current.x}
              x2={current.x}
              y1={BOX.padTop - 6}
              y2={baseY}
              className="stroke-accent"
              strokeOpacity={0.4}
              strokeWidth={1.5}
              strokeDasharray="3 4"
            />
            {pts.map((p, i) => (
              <circle
                key={p.id}
                cx={p.x}
                cy={p.y}
                r={i === idx ? 7 : 4.5}
                className={cn('stroke-accent', i === idx ? 'fill-accent' : 'fill-surface')}
                strokeWidth={i === idx ? 3 : 2.5}
              />
            ))}
            {pts.map((p, i) =>
              i % labelEvery === 0 || i === pts.length - 1 || i === idx ? (
                <text
                  key={`l-${p.id}`}
                  x={p.x}
                  y={baseY + 20}
                  textAnchor={p.x > BOX.width - BOX.padRight - 12 ? 'end' : 'middle'}
                  className={cn(
                    'text-[11px] tabular-nums',
                    i === idx ? 'fill-ink font-semibold' : 'fill-ink-muted',
                  )}
                >
                  {dayShort(p.takenAt).slice(0, 5)}
                </text>
              ) : null,
            )}
          </svg>
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -translate-y-[calc(100%+12px)] rounded-sm bg-ink px-2.5 py-1 text-caption font-semibold whitespace-nowrap text-canvas tabular-nums shadow-sm transition-[left,top] duration-200 ease-calm',
              align,
            )}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
          >
            {formatValue(point)}
            {unit}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-caption text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block size-3 rounded-pill border-2 border-accent bg-surface"
            />
            ваши значения{series.unit ? `, ${series.unit}` : ''}
          </span>
          {model.bands.length > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-4 rounded-xs bg-secondary-soft"
              />
              диапазон с бланка
            </span>
          ) : null}
        </div>
      </div>

      <PointCard
        point={point}
        prev={prev}
        series={series}
        quiet={quiet}
        linkToDetails={linkToDetails}
      />
    </div>
  )
}

function PointCard({
  point,
  prev,
  series,
  quiet,
  linkToDetails,
}: {
  point: LabValuePoint
  prev: LabValuePoint | undefined
  series: LabSeries
  quiet: boolean
  linkToDetails: boolean
}) {
  const unit = series.unit ? ` ${series.unit}` : ''
  const range = formatRange(point.refLow, point.refHigh, point.refText)
  const outside = isOutsideBlankRange(point.value, point.refLow, point.refHigh)
  const week = quiet ? null : weekLabel(point)
  const delta =
    prev && typeof prev.value === 'number' && typeof point.value === 'number'
      ? Number((point.value - prev.value).toFixed(6))
      : null

  return (
    <section
      aria-live="polite"
      aria-label="Выбранное значение"
      className="rounded-md bg-surface p-4"
    >
      <p className="text-caption text-ink-muted">
        {[dayShort(point.takenAt), week].filter(Boolean).join(' · ')}
      </p>
      <p className="mt-1 flex items-baseline gap-1.5">
        <span className="text-[2rem] leading-none font-semibold tracking-tight text-ink tabular-nums">
          {formatValue(point)}
        </span>
        {series.unit ? <span className="text-body text-ink-muted">{series.unit}</span> : null}
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-body-sm">
        <div className="rounded-sm bg-surface-sunken px-3 py-2">
          <dt className="text-caption text-ink-muted">На бланке</dt>
          <dd className="font-medium text-ink tabular-nums">{range ?? 'не указан'}</dd>
        </div>
        <div className="rounded-sm bg-surface-sunken px-3 py-2">
          <dt className="text-caption text-ink-muted">
            {prev ? `К ${dayShort(prev.takenAt).slice(0, 5)}` : 'Прошлое значение'}
          </dt>
          <dd className="font-medium text-ink tabular-nums">
            {delta !== null ? `${formatDelta(delta)}${unit}` : prev ? '—' : 'это первое'}
          </dd>
        </div>
      </dl>
      {outside ? (
        <p className="mt-3 inline-flex rounded-xs bg-surface-sunken px-2 py-0.5 text-caption font-medium text-ink">
          {OUTSIDE_NOTE}
        </p>
      ) : null}
      {linkToDetails ? (
        <Link
          href={`/kabinet/analizy/dinamika/${encodeURIComponent(series.id)}`}
          className="mt-3 -mb-1 flex min-h-tap items-center justify-between gap-2 border-t border-line pt-3 text-body-sm font-semibold text-accent"
        >
          Все значения и «Спросить врача»
          <ChevronRight aria-hidden="true" className="size-5" />
        </Link>
      ) : null}
    </section>
  )
}
