import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'

import { dayField, GROUPS, phaseField, weekField } from './shared/options'

export const DailyTasks: CollectionConfig = {
  slug: 'daily-tasks',
  labels: { singular: 'Задание дня', plural: 'Задания дня' },
  admin: {
    group: GROUPS.content,
    useAsTitle: 'text',
    defaultColumns: ['phase', 'week', 'day', 'text', 'kind'],
    hidden: hiddenUnlessEditor,
  },
  defaultSort: 'week',
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  fields: [
    { type: 'row', fields: [phaseField(), weekField(), dayField] },
    { name: 'text', type: 'text', label: 'Текст задания', required: true },
    {
      name: 'kind',
      type: 'select',
      label: 'Вид',
      required: true,
      defaultValue: 'action',
      options: [
        { label: 'Сделать', value: 'action' },
        { label: 'Прочитать', value: 'read' },
        { label: 'Записать в дневник', value: 'diary' },
        { label: 'Подготовиться к родам', value: 'prepare' },
        { label: 'Отдых и забота о себе', value: 'selfcare' },
      ],
    },
    {
      name: 'link',
      type: 'text',
      label: 'Ссылка (внутренняя или внешняя)',
      admin: { description: 'Например, /sumka или https://…' },
    },
  ],
}
