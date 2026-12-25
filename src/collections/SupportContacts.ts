import type { CollectionConfig } from 'payload'

import { anyone } from '@/access/common'
import { isEditorOrAdmin } from '@/access/isEditorOrAdmin'
import { hiddenUnlessEditor } from '@/access/roles'

import { GROUPS, isValidUrl, orderField } from './shared/options'

export const SupportContacts: CollectionConfig = {
  slug: 'support-contacts',
  labels: { singular: 'Контакт поддержки', plural: 'Куда обратиться' },
  admin: {
    group: GROUPS.content,
    useAsTitle: 'name',
    defaultColumns: ['name', 'kind', 'phone', 'order'],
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
    { name: 'name', type: 'text', label: 'Название', required: true },
    {
      name: 'kind',
      type: 'select',
      label: 'Тип',
      required: true,
      options: [
        { label: 'НКО', value: 'nko' },
        { label: 'Психологическая помощь', value: 'psychological' },
        { label: 'Горячая линия', value: 'hotline' },
        { label: 'Государственная структура', value: 'state' },
        { label: 'Юридическая помощь', value: 'legal' },
        { label: 'Чат / сообщество', value: 'community' },
      ],
    },
    {
      name: 'topics',
      type: 'select',
      label: 'Темы',
      hasMany: true,
      options: [
        { label: 'Кризисная помощь', value: 'crisis' },
        { label: 'Грудное вскармливание', value: 'breastfeeding' },
        { label: 'Психолог', value: 'psychology' },
        { label: 'Сон', value: 'sleep' },
        { label: 'Юридическая помощь и выплаты', value: 'legal' },
        { label: 'Другое', value: 'other' },
      ],
    },
    { name: 'description', type: 'textarea', label: 'Чем помогают' },
    {
      type: 'row',
      fields: [
        { name: 'phone', type: 'text', label: 'Телефон' },
        { name: 'url', type: 'text', label: 'Сайт или чат', validate: isValidUrl },
      ],
    },
    { name: 'hours', type: 'text', label: 'Часы работы' },
    {
      name: 'showInQuietMode',
      type: 'checkbox',
      label: 'Показывать в тихом режиме',
      defaultValue: true,
    },
    orderField,
  ],
}
