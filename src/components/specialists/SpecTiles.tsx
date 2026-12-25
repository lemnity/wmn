import Link from 'next/link'

import { specialistsHref, type SpecialistFilters } from '@/lib/specialists/filters'
import { SPECIALIZATIONS, type SpecializationValue } from '@/lib/specialists/specializations'

import { cn } from '../ui/cn'

/**
 * Плитки направлений на бежевой шапке (стиль v3): белые, эмодзи над плиткой, число специалистов.
 * Плитка — это фильтр: повторное нажатие на выбранную снимает его. Шесть направлений — в 3 колонки.
 */
export function SpecTiles({
  filters,
  counts,
}: {
  filters: SpecialistFilters
  counts: Record<SpecializationValue, number>
}) {
  return (
    <nav aria-label="Направления" className="grid grid-cols-3 gap-x-2 gap-y-7 pt-7">
      {SPECIALIZATIONS.map((s) => {
        const selected = filters.spec === s.value
        return (
          <Link
            key={s.value}
            href={specialistsHref({ ...filters, spec: selected ? undefined : s.value })}
            aria-current={selected ? 'true' : undefined}
            scroll={false}
            className={cn(
              'relative flex min-h-[5.5rem] flex-col items-center justify-end gap-0.5 rounded-md bg-surface px-1 pt-5 pb-3 text-center shadow-card',
              'transition-transform duration-200 ease-calm hover:-translate-y-0.5',
              selected && 'ring-2 ring-accent',
            )}
          >
            <span
              aria-hidden="true"
              className="emoji absolute -top-4 left-1/2 -translate-x-1/2 text-[1.75rem] leading-none drop-shadow-sm select-none"
            >
              {s.emoji}
            </span>
            <span className="text-title-sm font-bold tabular-nums text-ink">{counts[s.value]}</span>
            <span className={cn('text-caption leading-tight', selected ? 'font-semibold text-accent' : 'text-ink-muted')}>
              {s.plural}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
