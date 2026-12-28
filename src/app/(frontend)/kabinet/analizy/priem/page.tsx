import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { dayShort, weekLabel } from '@/components/lab/ValueList'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { listLabValues } from '@/data/lab'
import { buildSeries, formatRange, formatValue } from '@/lib/lab/indicators'

import { requireHealthConsent } from '../../guard'

export const metadata = { title: 'Для приёма — Мама рядом' }

/**
 * «Для приёма»: крупная таблица последних значений, чтобы показать врачу с телефона.
 * Без оценок и пометок — только значение, дата и диапазон с бланка.
 */
export default async function LabAppointmentPage() {
  const { session, user } = await requireHealthConsent('/kabinet/analizy/priem')
  const series = buildSeries(await listLabValues(user)).sort((a, b) => a.label.localeCompare(b.label, 'ru'))

  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle back={{ href: '/kabinet/analizy', label: 'Мои анализы' }} title="Для приёма" lead="Последние значения каждого показателя. Можно показать врачу." />
      {series.length === 0 ? (
        <EmptyState
          title="Пока нет значений"
          description="Когда вы добавите показатели, здесь появится таблица для приёма."
          action={<ButtonLink href="/kabinet/analizy/dobavit" variant="secondary">Ввести показатели</ButtonLink>}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg bg-surface">
          <table className="w-full text-left">
            <caption className="sr-only">Последние значения анализов</caption>
            <thead>
              <tr className="text-body-sm text-ink-muted">
                <th scope="col" className="px-3 py-3 font-medium sm:px-4">Показатель</th>
                <th scope="col" className="px-2 py-3 text-right font-medium">Значение</th>
                <th scope="col" className="px-3 py-3 font-medium sm:px-4">На бланке</th>
              </tr>
            </thead>
            <tbody>
              {series.map((s) => {
                const p = s.latest
                const week = session.quietMode ? null : weekLabel(p)
                return (
                  <tr key={s.id} className="border-t border-line align-top">
                    <th scope="row" className="px-3 py-3 font-normal sm:px-4">
                      <span className="block text-title-sm font-semibold text-ink">{s.label}</span>
                      <span className="block text-body-sm text-ink-muted tabular-nums">
                        {[dayShort(p.takenAt), week].filter(Boolean).join(', ')}
                      </span>
                    </th>
                    <td className="px-2 py-3 text-right font-display text-title font-semibold text-ink tabular-nums whitespace-nowrap">
                      {formatValue(p)}
                      {s.unit ? <span className="block text-body-sm font-normal text-ink-muted">{s.unit}</span> : null}
                    </td>
                    <td className="px-3 py-3 text-body whitespace-nowrap sm:px-4 text-ink-muted tabular-nums">{formatRange(p.refLow, p.refHigh, p.refText) ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
