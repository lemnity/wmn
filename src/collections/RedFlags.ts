import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'

import { GROUPS, orderField, phaseField, reviewFields } from './shared/options'

export const RedFlags: CollectionConfig = {
  slug: 'red-flags',
  labels: { singular: 'Красный флаг', plural: 'Красные флаги' },
  admin: {
    group: GROUPS.content,
    useAsTitle: 'title',
    defaultColumns: ['title', 'phase', 'urgency', 'order', 'reviewedAt'],
    hidden: hiddenUnlessEditor,
  },
  defaultSort: 'order',
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    phaseField(),
    { name: 'title', type: 'text', label: 'Симптом', required: true },
    { name: 'description', type: 'textarea', label: 'Что делать', required: true },
    {
      name: 'urgency',
      type: 'select',
      label: 'Срочность',
      required: true,
      options: [
        { label: 'Сразу звонить 103 / 112', value: 'call_emergency' },
        { label: 'Срочно в роддом', value: 'go_maternity' },
        { label: 'К врачу в ближайшие сутки', value: 'doctor_soon' },
      ],
    },
    orderField,
    ...reviewFields,
  ],
}
