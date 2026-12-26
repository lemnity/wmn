import { LayoutList } from 'lucide-react'
import Link from 'next/link'

import {
  LISTING_TYPES,
  listingsHref,
  type ListingFilters,
  type ListingType,
} from '@/lib/listings/options'

import { cn } from '../ui/cn'
import { LISTING_TYPE_ICONS } from './listingIcons'

/**
 * Чипы типов «Все / Отдам / Нужно / Обмен / Продам» — ссылки-фильтры `?tip=` (aria-current у выбранного).
 * На телефоне — лента с прокруткой вбок, на ПК — в строку. Счётчик — сколько объявлений в разделе.
 */
export function ListingTypeChips({
  filters,
  counts,
}: {
  filters: ListingFilters
  counts: Record<ListingType | 'all', number>
}) {
  const items: { value?: ListingType; label: string; Icon: typeof LayoutList; count: number }[] = [
    { value: undefined, label: 'Все', Icon: LayoutList, count: counts.all },
    ...LISTING_TYPES.map((t) => ({
      value: t.value,
      label: t.label,
      Icon: LISTING_TYPE_ICONS[t.value],
      count: counts[t.value],
    })),
  ]
  return (
    <nav aria-label="Тип объявления" className="pt-5">
      <ul className="-mx-gutter flex snap-x gap-2 overflow-x-auto scroll-px-gutter px-gutter py-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {items.map(({ value, label, Icon, count }) => {
          const selected = filters.type === value
          return (
            <li key={label} className="shrink-0 snap-start">
              <Link
                href={listingsHref({ ...filters, type: value })}
                aria-current={selected ? 'true' : undefined}
                scroll={false}
                className={cn(
                  'inline-flex min-h-12 items-center gap-2 rounded-pill py-1.5 pr-4 pl-1.5 text-body-sm font-medium shadow-xs',
                  'transition-colors duration-200 ease-calm',
                  selected
                    ? 'bg-accent text-on-accent'
                    : 'bg-surface text-ink hover:bg-accent-soft lg:border lg:border-line lg:hover:border-accent/40',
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
                <span className="whitespace-nowrap">{label}</span>
                <span
                  className={cn(
                    'text-caption tabular-nums',
                    selected ? 'text-on-accent' : 'text-ink-muted',
                  )}
                >
                  {count}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
