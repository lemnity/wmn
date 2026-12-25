import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'

import { dayField, GROUPS, phaseField, reviewFields, weekField } from './shared/options'

export const DailyTips: CollectionConfig = {
  slug: 'daily-tips',
  labels: { singular: 'Подсказка дня', plural: 'Подсказки дня' },
  admin: {
    group: GROUPS.content,
    useAsTitle: 'text',
    defaultColumns: ['phase', 'week', 'day', 'text', 'reviewedAt'],
    hidden: hiddenUnlessEditor,
  },
  defaultSort: 'week',
  // Одна подсказка на день этапа — как у недель
  indexes: [{ fields: ['phase', 'week', 'day'], unique: true }],
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    { type: 'row', fields: [phaseField(), weekField(), dayField] },
    { name: 'text', type: 'textarea', label: 'Текст подсказки', required: true },
    { name: 'source', type: 'text', label: 'Источник', required: true },
    ...reviewFields,
  ],
}
