import { MessageCircleQuestion, Trash2 } from 'lucide-react'
import Link from 'next/link'

import {
  formatRange,
  formatValue,
  isOutsideBlankRange,
  seriesId,
  type LabValuePoint,
} from '@/lib/lab/indicators'
import { indicatorLabel } from '@/lib/lab/indicators'

import { Tag } from '../ui/Badge'
import { dayShort, weekLabel } from './format'
import { OUTSIDE_NOTE } from './labText'

export { dayShort, weekLabel }

/**
 * Список значений: название, значение с единицами, диапазон с бланка и — нейтрально, без цвета
 * и иконки тревоги — «вне диапазона, указанного на бланке» рядом с «Спросить врача».
 */
export function ValueList({
  values,
  back,
  quiet,
  askAction,
  deleteAction,
  showDate = false,
  linkToSeries = true,
}: {
  values: LabValuePoint[]
  back: string
  quiet: boolean
  askAction: (formData: FormData) => Promise<void>
  deleteAction: (formData: FormData) => Promise<void>
  showDate?: boolean
  linkToSeries?: boolean
}) {
  return (
    <ul className="overflow-hidden rounded-md bg-surface">
      {values.map((v) => {
        const range = formatRange(v.refLow, v.refHigh, v.refText)
        const outside = isOutsideBlankRange(v.value, v.refLow, v.refHigh)
        const week = quiet ? null : weekLabel(v)
        const label = indicatorLabel(v.indicator)
        return (
          <li
            key={v.id}
            className="relative flex flex-col gap-2 px-4 py-3 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-4 not-first:before:h-px not-first:before:bg-line"
          >
            <div className="flex items-baseline justify-between gap-3">
              {linkToSeries ? (
                <Link
                  href={`/kabinet/analizy/dinamika/${encodeURIComponent(seriesId(v.indicator, v.unit))}`}
                  className="text-body-sm font-medium text-ink underline-offset-2 hover:underline"
                >
                  {label}
                </Link>
              ) : (
                <span className="text-body-sm font-medium text-ink">{label}</span>
              )}
              <span className="shrink-0 text-body font-semibold text-ink tabular-nums">
                {formatValue(v)}
                {v.unit ? <span className="font-normal text-ink-muted"> {v.unit}</span> : null}
              </span>
            </div>
            <p className="text-caption text-ink-muted">
              {[
                showDate ? dayShort(v.takenAt) : null,
                week,
                range ? `на бланке: ${range}` : 'диапазона на бланке нет',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {outside ? <Tag>{OUTSIDE_NOTE}</Tag> : null}
              <form action={askAction} className="contents">
                <input type="hidden" name="id" value={v.id} />
                <input type="hidden" name="back" value={back} />
                <button
                  type="submit"
                  className="inline-flex min-h-tap items-center gap-1.5 rounded-pill px-2 text-body-sm font-semibold text-accent hover:bg-accent-soft"
                >
                  <MessageCircleQuestion aria-hidden="true" className="size-5" strokeWidth={1.75} />
                  Спросить врача
                </button>
              </form>
              <form action={deleteAction} className="ml-auto contents">
                <input type="hidden" name="id" value={v.id} />
                <input type="hidden" name="back" value={back} />
                <button
                  type="submit"
                  aria-label={`Удалить значение: ${label}, ${dayShort(v.takenAt)}`}
                  title="Удалить значение"
                  className="ml-auto inline-flex size-tap items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunken"
                >
                  <Trash2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
                </button>
              </form>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
