import { notFound } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { dayShort } from '@/components/lab/format'
import { LabChartInteractive } from '@/components/lab/LabChartInteractive'
import { LAB_DISCLAIMER } from '@/components/lab/labText'
import { ValueList } from '@/components/lab/ValueList'
import { Notice } from '@/components/ui/Notice'
import { listLabValues } from '@/data/lab'
import { summarizeSeries } from '@/lib/lab/chart'
import { buildSeries, formatNumber } from '@/lib/lab/indicators'

import { requireHealthConsent } from '../../../guard'
import { askDoctorAction, deleteValueAction } from '../../actions'

export const metadata = { title: 'Динамика показателя — Мама рядом' }

/** Показатель: сводка, интерактивный график, все значения со «Спросить врача» и удалением. */
export default async function LabSeriesPage(props: {
  params: Promise<{ series: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ series: raw }, sp] = await Promise.all([props.params, props.searchParams])
  const back = `/kabinet/analizy/dinamika/${raw}`
  const { session, user } = await requireHealthConsent(back)
  const id = decodeURIComponent(raw)
  const series = buildSeries(await listLabValues(user)).find((s) => s.id === id)
  if (!series) notFound()
  const sum = summarizeSeries(series.points)
  const facts = [
    { label: 'Записей', value: String(sum.count) },
    {
      label: 'Период',
      value: sum.count > 1 ? `${dayShort(sum.firstDay).slice(0, 5)} – ${dayShort(sum.lastDay).slice(0, 5)}` : dayShort(sum.lastDay),
    },
    ...(sum.min !== null && sum.max !== null && sum.numericCount > 1
      ? [{ label: `Разброс${series.unit ? `, ${series.unit}` : ''}`, value: `${formatNumber(sum.min)} – ${formatNumber(sum.max)}` }]
      : []),
  ]

  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle title={series.label} lead={series.unit ? `Единицы: ${series.unit}` : undefined} />
      {sp.vopros ? (
        <Notice tone="success" live>
          Вопрос добавлен в дневник — он в списке «Вопросы врачу».
        </Notice>
      ) : sp.udaleno ? (
        <Notice tone="info" live>
          Значение удалено.
        </Notice>
      ) : null}
      <dl className="grid grid-cols-3 px-1">
        {facts.map((f) => (
          <div key={f.label} className="flex min-w-0 flex-col gap-0.5 px-3 first:pl-0 not-first:border-l not-first:border-line">
            <dt className="text-caption text-ink-muted">{f.label}</dt>
            <dd className="text-body-sm font-semibold text-ink tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>
      <LabChartInteractive series={[series]} quiet={session.quietMode} />
      <p className="px-1 text-caption text-ink-muted">{LAB_DISCLAIMER}</p>
      <section className="flex flex-col gap-2">
        <h2 className="px-4 text-body-sm font-semibold text-ink">Значения</h2>
        <ValueList
          values={[...series.points].reverse()}
          back={back}
          quiet={session.quietMode}
          askAction={askDoctorAction}
          deleteAction={deleteValueAction}
          showDate
          linkToSeries={false}
        />
      </section>
    </div>
  )
}
