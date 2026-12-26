import { ChevronRight } from 'lucide-react'
import Link from 'next/link'

import { specialistsHref, type SpecialistFilters } from '@/lib/specialists/filters'
import { SPECIALIZATIONS, type SpecializationValue } from '@/lib/specialists/specializations'

import { cn } from '../ui/cn'
import { SPEC_ICONS } from './specIcons'

/**
 * «Направления» каталога: заголовок со «Все ›» и пилюли 48px с иконкой направления в круге 36px.
 * Пилюля — фильтр `?spec=` (повторное нажатие снимает), выбранная залита акцентом с белым текстом
 * и помечена aria-current. На телефоне — лента с прокруткой вбок, на ПК (lg+) — строки с переносом.
 */
export function SpecChips({
  filters,
  counts,
}: {
  filters: SpecialistFilters
  counts: Record<SpecializationValue, number>
}) {
  return (
    <nav aria-labelledby="spec-dirs" className="flex flex-col gap-2 pt-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="spec-dirs" className="text-body-sm font-semibold">
          Направления
        </h2>
        <Link
          href={specialistsHref({ ...filters, spec: undefined })}
          scroll={false}
          aria-current={filters.spec ? undefined : 'true'}
          className="-my-3 inline-flex min-h-tap items-center gap-0.5 text-body-sm font-medium text-accent hover:underline hover:underline-offset-4"
        >
          Все
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <ul className="-mx-gutter flex snap-x gap-2 overflow-x-auto scroll-px-gutter px-gutter py-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {SPECIALIZATIONS.map((s) => {
          const selected = filters.spec === s.value
          const Icon = SPEC_ICONS[s.value]
          return (
            <li key={s.value} className="shrink-0 snap-start">
              <Link
                href={specialistsHref({ ...filters, spec: selected ? undefined : s.value })}
                aria-current={selected ? 'true' : undefined}
                scroll={false}
                className={cn(
                  'inline-flex min-h-12 items-center gap-2.5 rounded-pill py-1.5 pr-4 pl-1.5 text-body-sm font-medium shadow-xs',
                  'transition-colors duration-200 ease-calm',
                  selected
                    ? 'bg-accent text-on-accent'
                    : 'bg-surface text-ink hover:bg-surface-sunken lg:border lg:border-line',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex size-9 shrink-0 items-center justify-center rounded-pill [&_svg]:size-[1.125rem]',
                    selected ? 'bg-on-accent/20 text-on-accent' : 'bg-accent-soft text-accent',
                  )}
                >
                  <Icon strokeWidth={1.75} />
                </span>
                <span className="whitespace-nowrap">{s.plural}</span>
                <span className={cn('text-caption tabular-nums', selected ? 'text-on-accent' : 'text-ink-muted')}>
                  {counts[s.value]}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
