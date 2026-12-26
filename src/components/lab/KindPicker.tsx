'use client'

import { useState } from 'react'

import { LAB_KINDS, type LabKind } from '@/lib/lab/indicators'

import { Chip } from '../ui/Chip'

/** Тип анализа чипами с переносом (7 вариантов — лента с прокруткой прятала бы половину). */
export function KindPicker({
  name,
  defaultValue = 'other',
}: {
  name: string
  defaultValue?: LabKind
}) {
  const [kind, setKind] = useState<LabKind>(defaultValue)
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-body-sm font-medium text-ink">Что за анализ</legend>
      <input type="hidden" name={name} value={kind} />
      <div role="group" aria-label="Тип анализа" className="flex flex-wrap gap-2">
        {LAB_KINDS.map((k) => (
          <Chip key={k.value} selected={kind === k.value} onClick={() => setKind(k.value)}>
            {k.label}
          </Chip>
        ))}
      </div>
    </fieldset>
  )
}
