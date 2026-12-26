import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'

import { GROUPS, phaseField, reviewFields, weekField } from './shared/options'

export const PregnancyWeeks: CollectionConfig = {
  slug: 'pregnancy-weeks',
  labels: { singular: 'Неделя', plural: 'Недели' },
  admin: {
    group: GROUPS.content,
    useAsTitle: 'title',
    defaultColumns: ['phase', 'week', 'title', 'reviewedAt'],
    hidden: hiddenUnlessEditor,
  },
  defaultSort: 'week',
  // Неделя уникальна в паре с этапом.
  indexes: [{ fields: ['phase', 'week'], unique: true }],
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    { type: 'row', fields: [phaseField(), weekField()] },
    { name: 'title', type: 'text', label: 'Заголовок', required: true },
    { name: 'body', type: 'richText', label: 'Текст', required: true },
    {
      name: 'checklist',
      type: 'array',
      label: 'Чек-лист недели',
      labels: { singular: 'Пункт', plural: 'Пункты' },
      fields: [{ name: 'text', type: 'text', label: 'Пункт', required: true }],
    },
    ...reviewFields,
  ],
}
