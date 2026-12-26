import type { CollectionConfig } from 'payload'

import { isLoggedIn, nobodyField } from '@/access/common'
import { isSelf } from '@/access/isSelfOrAdmin'
import { checkLabValueDocument, setLabPhaseAndWeek } from '@/hooks/lab'
import { setOwner } from '@/hooks/setOwner'

import { GROUPS, phaseField } from './shared/options'

/**
 * Показатели анализов: значение женщины и диапазон, напечатанный на её бланке. Без оценок
 * (rules.md 1.5) — поля «норма» здесь нет намеренно. Только владелица, в админке скрыто.
 */
export const LabValues: CollectionConfig = {
  slug: 'lab-values',
  labels: { singular: 'Показатель анализа', plural: 'Показатели анализов' },
  admin: { group: GROUPS.users, hidden: true },
  defaultSort: '-takenAt',
  access: {
    read: isSelf(),
    create: isLoggedIn,
    update: isSelf(),
    delete: isSelf(),
  },
  hooks: {
    beforeChange: [setOwner('user'), checkLabValueDocument, setLabPhaseAndWeek],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      label: 'Владелица',
      required: true,
      index: true,
      access: { update: nobodyField },
    },
    {
      name: 'document',
      type: 'relationship',
      relationTo: 'lab-documents',
      label: 'Бланк',
      index: true,
    },
    {
      name: 'takenAt',
      type: 'date',
      label: 'Дата сдачи',
      required: true,
      index: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    phaseField({ access: { create: nobodyField, update: nobodyField }, admin: { readOnly: true } }),
    {
      name: 'week',
      type: 'number',
      label: 'Неделя',
      min: 1,
      max: 42,
      access: { create: nobodyField, update: nobodyField },
      admin: { readOnly: true },
    },
    {
      name: 'indicator',
      type: 'text',
      label: 'Показатель',
      required: true,
      index: true,
      maxLength: 120,
      admin: {
        description: 'Ключ справочника (src/lib/lab/indicators.ts) или название как на бланке.',
      },
    },
    {
      name: 'value',
      type: 'number',
      label: 'Значение',
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
        const text = siblingData?.valueText
        const hasNum = typeof value === 'number' && Number.isFinite(value)
        const hasText = typeof text === 'string' && text.trim() !== ''
        return hasNum || hasText ? true : 'Укажите значение'
      },
    },
    { name: 'valueText', type: 'text', label: 'Значение (текстом)', maxLength: 40 },
    { name: 'unit', type: 'text', label: 'Единицы', maxLength: 30 },
    { name: 'refLow', type: 'number', label: 'Диапазон с бланка: от' },
    { name: 'refHigh', type: 'number', label: 'Диапазон с бланка: до' },
    { name: 'refText', type: 'text', label: 'Диапазон как на бланке', maxLength: 40 },
    {
      name: 'source',
      type: 'select',
      label: 'Источник',
      required: true,
      defaultValue: 'manual',
      options: [
        { label: 'Введено вручную', value: 'manual' },
        { label: 'Распознано и подтверждено', value: 'ocr_confirmed' },
      ],
    },
  ],
}
