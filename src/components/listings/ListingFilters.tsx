'use client'

import { ChevronDown, LayoutGrid, MapPin } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { DISTRICTS } from '@/data/labels'
import type { DistrictValue } from '@/data/types'
import {
  LISTING_CATEGORIES,
  listingCategoryLabel,
  listingsHref,
  type ListingCategory,
  type ListingFilters as Filters,
} from '@/lib/listings/options'

import { Chip, ChipGroup } from '../ui/Chip'
import { RadioGroup } from '../ui/RadioGroup'
import { Sheet } from '../ui/Sheet'

/** Район и категория — в листах (screens.md 3.14). Состояние в URL, ленту фильтрует сервер. */
export function ListingFilters({ filters }: { filters: Filters }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [open, setOpen] = useState<'district' | 'category' | null>(null)

  const go = (next: Filters) => {
    setOpen(null)
    startTransition(() => router.push(listingsHref(next), { scroll: false }))
  }

  const districtName = filters.district
    ? DISTRICTS.find((d) => d.value === filters.district)?.short
    : undefined

  return (
    <div aria-busy={pending || undefined}>
      <ChipGroup label="Фильтры" className="lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
        <Chip
          selected={Boolean(filters.district)}
          aria-haspopup="dialog"
          onClick={() => setOpen('district')}
          icon={<MapPin strokeWidth={1.75} />}
        >
          {districtName ?? 'Район'}
          <ChevronDown aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </Chip>
        <Chip
          selected={Boolean(filters.category)}
          aria-haspopup="dialog"
          onClick={() => setOpen('category')}
          icon={<LayoutGrid strokeWidth={1.75} />}
        >
          {filters.category ? listingCategoryLabel(filters.category) : 'Категория'}
          <ChevronDown aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </Chip>
      </ChipGroup>

      <Sheet open={open === 'district'} onClose={() => setOpen(null)} title="Район">
        <RadioGroup<'' | DistrictValue>
          legend="Район"
          hideLegend
          value={filters.district ?? ''}
          options={[
            { value: '', label: 'Любой район' },
            ...DISTRICTS.map((d) => ({ value: d.value, label: d.label })),
          ]}
          onChange={(v) => go({ ...filters, district: v || undefined })}
        />
      </Sheet>

      <Sheet open={open === 'category'} onClose={() => setOpen(null)} title="Категория">
        <RadioGroup<'' | ListingCategory>
          legend="Категория"
          hideLegend
          value={filters.category ?? ''}
          options={[
            { value: '', label: 'Все категории' },
            ...LISTING_CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
          ]}
          onChange={(v) => go({ ...filters, category: v || undefined })}
        />
      </Sheet>
    </div>
  )
}
