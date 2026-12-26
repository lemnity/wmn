'use client'

import { ChevronDown, MapPin } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { DISTRICTS } from '@/data/labels'
import type { DistrictValue } from '@/data/types'
import { specialistsHref, type SpecialistFilters as Filters } from '@/lib/specialists/filters'
import type { FormatValue } from '@/lib/specialists/specializations'

import { Chip, ChipGroup } from '../ui/Chip'
import { RadioGroup } from '../ui/RadioGroup'
import { Sheet } from '../ui/Sheet'

const FORMAT_CHIPS: { value: FormatValue; label: string }[] = [
  { value: 'visit', label: 'Выезд на дом' },
  { value: 'online', label: 'Онлайн' },
]

/** Район и формат работы. Состояние — в URL, список фильтрует сервер (как в каталоге роддомов). */
export function SpecialistFilters({ filters }: { filters: Filters }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [districtOpen, setDistrictOpen] = useState(false)

  const go = (next: Filters) => {
    startTransition(() => router.push(specialistsHref(next), { scroll: false }))
  }

  const toggleFormat = (f: FormatValue) => {
    const set = new Set(filters.formats ?? [])
    if (set.has(f)) set.delete(f)
    else set.add(f)
    go({ ...filters, formats: Array.from(set) })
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
          onClick={() => setDistrictOpen(true)}
          icon={<MapPin strokeWidth={1.75} />}
        >
          {districtName ?? 'Район'}
          <ChevronDown aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </Chip>
        {FORMAT_CHIPS.map((f) => (
          <Chip
            key={f.value}
            selected={filters.formats?.includes(f.value) ?? false}
            onClick={() => toggleFormat(f.value)}
          >
            {f.label}
          </Chip>
        ))}
      </ChipGroup>

      <Sheet
        open={districtOpen}
        onClose={() => setDistrictOpen(false)}
        title="Район"
        description="Покажем специалистов, которые принимают или выезжают в этот район."
      >
        <RadioGroup<'' | DistrictValue>
          legend="Район"
          hideLegend
          value={filters.district ?? ''}
          options={[
            { value: '', label: 'Любой район' },
            ...DISTRICTS.map((d) => ({ value: d.value, label: d.label })),
          ]}
          onChange={(v) => {
            setDistrictOpen(false)
            go({ ...filters, district: v || undefined })
          }}
        />
      </Sheet>
    </div>
  )
}
