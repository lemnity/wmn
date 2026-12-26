'use client'

import { ChevronDown, MapPin } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { DISTRICTS } from '@/data/labels'
import type { DistrictValue, MaternityFilters, ServiceValue } from '@/data/types'

import { Chip, ChipGroup } from '../ui/Chip'
import { Input } from '../ui/Input'
import { RadioGroup } from '../ui/RadioGroup'
import { Sheet } from '../ui/Sheet'
import { catalogHref } from './catalogQuery'

const SERVICE_CHIPS: { value: ServiceValue; label: string }[] = [
  { value: 'partner_birth', label: 'Партнёрские роды' },
  { value: 'joint_stay', label: 'Совместное пребывание' },
  { value: 'oms_no_referral', label: 'Без направления' },
]

/**
 * Поиск и фильтры каталога. Состояние живёт в URL (searchParams), список фильтрует сервер.
 * Без JS работает поиск — это обычная GET-форма со скрытыми полями текущих фильтров.
 */
export function CatalogFilters({ filters }: { filters: MaternityFilters }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [districtOpen, setDistrictOpen] = useState(false)
  const [q, setQ] = useState(filters.q ?? '')

  const go = (next: MaternityFilters) => {
    startTransition(() => {
      router.push(catalogHref(next), { scroll: false })
    })
  }

  const toggleService = (s: ServiceValue) => {
    const set = new Set(filters.services ?? [])
    if (set.has(s)) set.delete(s)
    else set.add(s)
    go({ ...filters, services: Array.from(set) })
  }

  const districtName = filters.district
    ? DISTRICTS.find((d) => d.value === filters.district)?.short
    : undefined

  return (
    <div className="flex flex-col gap-3" aria-busy={pending || undefined}>
      <form
        role="search"
        action="/roddoma"
        method="get"
        onSubmit={(e) => {
          e.preventDefault()
          go({ ...filters, q: q.trim() || undefined })
        }}
      >
        <Input
          label="Поиск по названию или улице"
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onBlur={() => {
            if ((filters.q ?? '') !== q.trim()) go({ ...filters, q: q.trim() || undefined })
          }}
          placeholder="Название или улица"
        />
        {/* Для работы без JS: текущие фильтры уходят вместе с запросом */}
        {filters.district ? <input type="hidden" name="district" value={filters.district} /> : null}
        {(filters.services ?? []).map((s) => (
          <input key={s} type="hidden" name="service" value={s} />
        ))}
        {filters.acceptingNow ? <input type="hidden" name="free" value="1" /> : null}
        {filters.hasVideo ? <input type="hidden" name="video" value="1" /> : null}
      </form>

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
        <Chip
          selected={Boolean(filters.acceptingNow)}
          onClick={() => go({ ...filters, acceptingNow: !filters.acceptingNow || undefined })}
        >
          Принимает сейчас
        </Chip>
        {SERVICE_CHIPS.map((s) => (
          <Chip
            key={s.value}
            selected={filters.services?.includes(s.value) ?? false}
            onClick={() => toggleService(s.value)}
          >
            {s.label}
          </Chip>
        ))}
        <Chip
          selected={Boolean(filters.hasVideo)}
          onClick={() => go({ ...filters, hasVideo: !filters.hasVideo || undefined })}
        >
          Есть видео
        </Chip>
      </ChipGroup>

      <Sheet
        open={districtOpen}
        onClose={() => setDistrictOpen(false)}
        title="Район"
        description="Покажем роддома в выбранном районе Челябинска или в области."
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
