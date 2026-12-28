'use client'

import { useState, type ReactNode } from 'react'

import type { Phase } from '@/data/types'

import { SegmentedControl } from '../ui/SegmentedControl'
import { PHASE_PARAM } from './phaseParam'

/**
 * Переключатель «Беременность / После родов» (коротко: на 360px длинная подпись ломалась в две строки). Оба списка уже отрисованы сервером,
 * переключение мгновенное и работает без сети; адрес обновляется, чтобы ссылкой можно было поделиться.
 */
export function PhaseSwitch({
  initial,
  pregnancy,
  postpartum,
}: {
  initial: Phase
  pregnancy: ReactNode
  postpartum: ReactNode
}) {
  const [phase, setPhase] = useState<Phase>(initial)

  return (
    <div className="flex flex-col gap-6">
      <SegmentedControl<Phase>
        label="Период"
        value={phase}
        options={[
          { value: 'pregnancy', label: 'Беременность' },
          { value: 'postpartum', label: 'После родов' },
        ]}
        onChange={(v) => {
          setPhase(v)
          const url = new URL(window.location.href)
          if (v === 'pregnancy') url.searchParams.delete('etap')
          else url.searchParams.set('etap', PHASE_PARAM[v])
          window.history.replaceState(window.history.state, '', url)
        }}
      />
      <div hidden={phase !== 'pregnancy'}>{pregnancy}</div>
      <div hidden={phase !== 'postpartum'}>{postpartum}</div>
    </div>
  )
}
