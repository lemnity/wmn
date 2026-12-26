import { Check } from 'lucide-react'
import Link from 'next/link'

import { SERVICES } from '@/data/labels'
import type { MaternityView } from '@/data/types'

/**
 * Мини-матрица сравнения условий: строки — условия, столбцы — роддома. Описательная:
 * «указано» / «не указано», без оценок и без красного. Настоящая <table>, поэтому
 * диктор читает её как таблицу; отметка дублируется словом (sr-only).
 * Показываем только условия, которые указал хотя бы один роддом из списка.
 */
export function ServicesMatrix({ list }: { list: MaternityView[] }) {
  const rows = SERVICES.filter((s) => list.some((m) => m.serviceValues.includes(s.value)))
  if (!rows.length || list.length < 2) return null

  return (
    <div className="relative -mx-gutter overflow-x-auto px-gutter lg:mx-0 lg:px-0">
      <table className="w-full min-w-[22rem] border-separate border-spacing-0 overflow-hidden rounded-lg bg-surface text-left">
        <caption className="sr-only">
          Условия роддомов: отмечено, если роддом указал условие
        </caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="min-w-[10rem] px-4 pt-4 pb-3 align-bottom text-caption font-medium text-ink-muted"
            >
              Условие
            </th>
            {list.map((m) => (
              <th
                key={m.id}
                scope="col"
                className="w-[7rem] min-w-[6.5rem] px-2 pt-4 pb-3 text-center align-bottom text-caption font-semibold text-ink"
              >
                <Link
                  href={`/roddoma/${m.slug}`}
                  className="inline-flex min-h-tap items-end justify-center text-balance underline-offset-4 hover:underline"
                >
                  {m.shortName}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.value}>
              <th
                scope="row"
                className="border-t border-line px-4 py-2.5 text-body-sm font-normal text-ink"
              >
                {s.label}
              </th>
              {list.map((m) => {
                const has = m.serviceValues.includes(s.value)
                return (
                  <td key={m.id} className="border-t border-line px-2 py-2.5 text-center">
                    {has ? (
                      <span className="inline-grid size-7 place-items-center rounded-pill bg-accent-soft text-accent-ink">
                        <Check aria-hidden="true" className="size-4" strokeWidth={2.25} />
                        <span className="sr-only">указано</span>
                      </span>
                    ) : (
                      <span className="inline-grid size-7 place-items-center">
                        <span aria-hidden="true" className="size-1.5 rounded-pill bg-border/60" />
                        <span className="sr-only">не указано</span>
                      </span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
