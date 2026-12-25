import type { Metadata } from 'next'

import { PodborWizard } from '@/components/podbor/PodborWizard'
import { formatMonth, todayLocalDay } from '@/data/dates'

import { findMaternities } from './actions'

export const metadata: Metadata = {
  title: 'Подбор роддома за минуту — Скоро встреча',
  description:
    'Пять вопросов: район, партнёрские роды, совместное пребывание, направление и дата родов. Два-три роддома с причинами.',
}

// Месяцы считаются от сегодняшней даты по Челябинску — страницу не кэшируем.
export const dynamic = 'force-dynamic'

/** Ближайшие 10 месяцев для вопроса о дате родов (беременность длится не дольше). */
function monthOptions(): { value: string; label: string }[] {
  const [y, m] = todayLocalDay().split('-').map(Number)
  return Array.from({ length: 10 }, (_, i) => {
    const idx = m - 1 + i
    const year = y + Math.floor(idx / 12)
    const month = idx % 12
    return {
      value: `${year}-${String(month + 1).padStart(2, '0')}`,
      label: formatMonth(year, month),
    }
  })
}

/** Подбор роддома — screens.md 3.5. */
export default function PodborPage() {
  return (
    <div className="flex flex-col pt-2">
      <h1 className="sr-only">Подбор роддома</h1>
      <PodborWizard months={monthOptions()} action={findMaternities} />
    </div>
  )
}
