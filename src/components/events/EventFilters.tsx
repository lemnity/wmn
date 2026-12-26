'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { EVENT_TYPES, eventsHref, type EventFilters as Filters } from '@/lib/events'

import { Chip, ChipGroup } from '../ui/Chip'

/** Фильтры афиши: тип, бесплатно/платно, свободные места, онлайн. Состояние — в URL, фильтрует сервер. */
export function EventFilters({ filters, types }: { filters: Filters; types: string[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const go = (next: Filters) =>
    startTransition(() => router.push(eventsHref(next), { scroll: false }))

  // Показываем только типы, которые есть в ближайших событиях, плюс выбранный.
  const typeChips = EVENT_TYPES.filter((t) => types.includes(t.value) || t.value === filters.type)

  return (
    <div aria-busy={pending || undefined} className="flex flex-col gap-2">
      <ChipGroup
        label="Тип мероприятия"
        className="lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0"
      >
        <Chip selected={!filters.type} onClick={() => go({ ...filters, type: undefined })}>
          Все
        </Chip>
        {typeChips.map((t) => (
          <Chip
            key={t.value}
            selected={filters.type === t.value}
            onClick={() => go({ ...filters, type: filters.type === t.value ? undefined : t.value })}
          >
            {t.plural}
          </Chip>
        ))}
      </ChipGroup>
      <ChipGroup label="Условия" className="lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
        <Chip
          selected={filters.price === 'free'}
          onClick={() => go({ ...filters, price: filters.price === 'free' ? undefined : 'free' })}
        >
          Бесплатные
        </Chip>
        <Chip
          selected={filters.price === 'paid'}
          onClick={() => go({ ...filters, price: filters.price === 'paid' ? undefined : 'paid' })}
        >
          Платные
        </Chip>
        <Chip
          selected={Boolean(filters.seats)}
          onClick={() => go({ ...filters, seats: !filters.seats || undefined })}
        >
          Есть места
        </Chip>
        <Chip
          selected={Boolean(filters.online)}
          onClick={() => go({ ...filters, online: !filters.online || undefined })}
        >
          Онлайн
        </Chip>
      </ChipGroup>
    </div>
  )
}
