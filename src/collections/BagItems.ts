import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'

import { GROUPS, orderField } from './shared/options'

export const BagItems: CollectionConfig = {
  slug: 'bag-items',
  labels: { singular: 'Вещь в сумку', plural: 'Сумка в роддом' },
  admin: {
    group: GROUPS.content,
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'order'],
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
    { name: 'title', type: 'text', label: 'Что взять', required: true },
    {
      name: 'category',
      type: 'select',
      label: 'Раздел',
      required: true,
      options: [
        { label: 'Документы', value: 'documents' },
        { label: 'Для мамы — в родзал', value: 'mom_delivery' },
        { label: 'Для мамы — в палату', value: 'mom_ward' },
        { label: 'Для малыша', value: 'baby' },
        { label: 'На выписку', value: 'discharge' },
      ],
    },
    { name: 'note', type: 'textarea', label: 'Пояснение' },
    orderField,
  ],
}
