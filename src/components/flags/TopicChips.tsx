'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { SUPPORT_TOPICS } from '@/data/labels'
import type { SupportTopicValue } from '@/data/types'

import { Chip, ChipGroup } from '../ui/Chip'

/** Фильтр поддержки по темам: состояние в URL (?tema=…), список фильтрует сервер. */
export function TopicChips({ current }: { current?: SupportTopicValue }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const go = (topic?: SupportTopicValue) =>
    startTransition(() => router.push(topic ? `/podderzhka?tema=${topic}` : '/podderzhka', { scroll: false }))

  return (
    <div aria-busy={pending || undefined}>
      <ChipGroup label="Темы" className="lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
        <Chip selected={!current} onClick={() => go()}>
          Все
        </Chip>
        {SUPPORT_TOPICS.filter((t) => t.value !== 'other').map((t) => (
          <Chip key={t.value} selected={current === t.value} onClick={() => go(t.value)}>
            {t.label}
          </Chip>
        ))}
      </ChipGroup>
    </div>
  )
}
