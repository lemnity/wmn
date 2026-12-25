import { ChevronRight } from 'lucide-react'
import Link from 'next/link'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { dayShort } from '@/components/lab/format'
import { LabChartInteractive } from '@/components/lab/LabChartInteractive'
import { LAB_DISCLAIMER } from '@/components/lab/labText'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Notice } from '@/components/ui/Notice'
import { listLabValues } from '@/data/lab'
import { buildChart, formatDelta, summarizeSeries, type ChartBox } from '@/lib/lab/chart'
import { buildSeries, formatRange, formatValue, type LabSeries } from '@/lib/lab/indicators'

import { requireHealthConsent } from '../../guard'

export const metadata = { title: 'Динамика — Мама рядом' }

const SPARK: ChartBox = { width: 72, height: 32, padLeft: 3, padRight: 3, padTop: 4, padBottom: 4 }

/** Мини-график в строке показателя: только линия, без осей и подписей. */
function Sparkline({ series }: { series: LabSeries }) {
  const { points, bands } = buildChart(series.points, SPARK)
  if (points.length < 2) return <span aria-hidden="true" className="w-[72px] shrink-0" />
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${SPARK.width} ${SPARK.height}`} className="h-8 w-[72px] shrink-0">
      {bands.map((b, i) => (
        <rect key={i} x={b.x} y={b.y} width={b.width} height={Math.max(b.height, 1)} rx={2} className="fill-secondary-soft" />
      ))}
      <polyline
        points={points.map((p) => `${p.x},${p.y}`).join(' ')}
        fill="none"
        className="stroke-accent"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={points[points.length - 1]!.x} cy={points[points.length - 1]!.y} r={2.5} className="fill-accent" />
    </svg>
  )
}

function SeriesRow({ series }: { series: LabSeries }) {
  const sum = summarizeSeries(series.points)
  const range = formatRange(series.latest.refLow, series.latest.refHigh, series.latest.refText)
  const unit = series.unit ? ` ${series.unit}` : ''
  const n = sum.count
  const word = n % 10 === 1 && n % 100 !== 11 ? 'значение' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'значения' : 'значений'
  const count = `${n} ${word}`

  return (
    <li className="relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-4 not-first:before:h-px not-first:before:bg-line">
      <Link
        href={`/kabinet/analizy/dinamika/${encodeURIComponent(series.id)}`}
        className="flex min-h-tap-lg items-center gap-3 px-4 py-3 transition-colors duration-200 ease-calm hover:bg-surface-sunken active:bg-surface-sunken"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-body-sm font-medium text-ink">{series.label}</span>
          <span className="text-caption text-ink-muted tabular-nums">{count}</span>
          {range ? <span className="text-caption whitespace-nowrap text-ink-muted tabular-nums">на бланке {range}</span> : null}
        </span>
        <Sparkline series={series} />
        <span className="flex shrink-0 flex-col items-end">
          <span className="text-body-sm font-semibold whitespace-nowrap text-ink tabular-nums">
            {formatValue(series.latest)}
            <span className="font-normal text-ink-muted">{unit}</span>
          </span>
          {sum.delta !== null ? (
            <span className="text-caption whitespace-nowrap text-ink-muted tabular-nums">
              {formatDelta(sum.delta)} к {dayShort(sum.previousDay!).slice(0, 5)}
            </span>
          ) : null}
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
      </Link>
    </li>
  )
}

/** «Динамика»: интерактивный график сверху, ниже — показатели; строка ведёт на страницу показателя. */
export default async function LabDynamicsPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ session, user }, sp] = await Promise.all([requireHealthConsent('/kabinet/analizy/dinamika'), props.searchParams])
  const series = buildSeries(await listLabValues(user))

  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle title="Динамика" lead="Ваши значения по датам и диапазон, напечатанный на бланке." />
      {sp.sohraneno ? (
        <Notice tone="success" live>
          Показатели сохранены.
        </Notice>
      ) : null}
      {series.length === 0 ? (
        <EmptyState
          title="Пока нечего показать"
          description="Когда появятся показатели, здесь можно будет посмотреть, как они менялись."
          action={<ButtonLink href="/kabinet/analizy/dobavit" variant="secondary">Ввести показатели</ButtonLink>}
        />
      ) : (
        <>
          <LabChartInteractive series={series} quiet={session.quietMode} linkToDetails />
          <section aria-label="Показатели" className="flex flex-col gap-2">
            <h2 className="px-4 text-body-sm font-semibold text-ink">Показатели</h2>
            <ul className="overflow-hidden rounded-md bg-surface">
              {series.map((s) => (
                <SeriesRow key={s.id} series={s} />
              ))}
            </ul>
          </section>
          <p className="px-1 text-caption text-ink-muted">{LAB_DISCLAIMER}</p>
        </>
      )}
    </div>
  )
}
